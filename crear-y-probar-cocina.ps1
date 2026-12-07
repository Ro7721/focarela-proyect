param([string]$BaseUrl = 'http://localhost:8080')

$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
$Email = 'cocina@focarela.com'
$HttpClient = [System.Net.Http.HttpClient]::new()

function Convert-SecureStringToPlainText([Security.SecureString]$Value) {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

function Invoke-Api {
    param(
        [Parameter(Mandatory = $true)][string]$Method,
        [Parameter(Mandatory = $true)][string]$Path,
        [string]$Token,
        [object]$Body
    )

    $request = [System.Net.Http.HttpRequestMessage]::new(
        [System.Net.Http.HttpMethod]::new($Method), "$BaseUrl$Path")
    try {
        if ($Token) { [void]$request.Headers.TryAddWithoutValidation('Authorization', "Bearer $Token") }
        if ($PSBoundParameters.ContainsKey('Body')) {
            $json = ConvertTo-Json -InputObject $Body -Depth 20 -Compress
            $request.Content = [System.Net.Http.StringContent]::new(
                $json, [Text.Encoding]::UTF8, 'application/json')
        }
        $response = $HttpClient.SendAsync($request).GetAwaiter().GetResult()
        try {
            $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            $parsed = $text
            if ($text) { try { $parsed = ConvertFrom-Json -InputObject $text } catch { } }
            return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $parsed; Raw = $text }
        }
        finally { $response.Dispose() }
    }
    finally { $request.Dispose() }
}

function Get-Login([PSCredential]$Credential, [string]$ExpectedRole) {
    $password = Convert-SecureStringToPlainText $Credential.Password
    try {
        $result = Invoke-Api -Method POST -Path '/usuario/login' -Body @{
            correo = $Credential.UserName
            password = $password
        }
    }
    finally { $password = $null }

    if ($result.Status -ne 200 -or -not $result.Body.token) {
        throw "Login fallido para el usuario proporcionado (HTTP $($result.Status))."
    }
    $role = ([string]$result.Body.rol).Trim().ToUpperInvariant()
    $roleValid = switch ($ExpectedRole) {
        'ADMIN' { $role -in @('ADMIN', 'ADMINISTRADOR'); break }
        'CAJERO' { $role -eq 'CAJERO'; break }
        'COCINA' { $role -in @('COCINA', 'COCINERO'); break }
    }
    if (-not $roleValid) { throw "El login respondió con rol '$role'; se esperaba $ExpectedRole." }
    return [string]$result.Body.token
}

function Get-PlainPassword([PSCredential]$Credential) {
    return Convert-SecureStringToPlainText $Credential.Password
}

try {
    $adminCredential = Get-Credential -Message 'Ingresa las credenciales de una cuenta ADMIN de Focarela'
    if (-not $adminCredential) { throw 'Se canceló la solicitud de credenciales ADMIN.' }
    $adminToken = Get-Login $adminCredential 'ADMIN'

    $lookup = Invoke-Api -Method GET -Path '/usuario/listar' -Token $adminToken
    if ($lookup.Status -ne 200) { throw "No se pudo comprobar si el correo ya existe (HTTP $($lookup.Status))." }
    $alreadyExists = @($lookup.Body) | Where-Object { ([string]$_.correo).Trim().ToLowerInvariant() -eq $Email }
    if ($alreadyExists) {
        throw "La cuenta $Email ya existe. No se modificó ni se restableció su contraseña."
    }

    do {
        $newUserCredential = Get-Credential -UserName $Email -Message 'Define la contraseña de COCINA (mínimo 8 caracteres)'
        if (-not $newUserCredential) { throw 'Se canceló la solicitud de contraseña para la nueva cuenta.' }
        $newPassword = Get-PlainPassword $newUserCredential
        $validPassword = $newPassword.Length -ge 8
        if (-not $validPassword) { Write-Warning 'El backend requiere al menos 8 caracteres. Vuelve a intentarlo.' }
    } while (-not $validPassword)

    try {
        $createResult = Invoke-Api -Method POST -Path '/usuario/insertar' -Token $adminToken -Body @{
            nombre = 'Cocina'
            apellido = 'Focarela'
            correo = $Email
            password = $newPassword
            rol = 'COCINA'
            estado = $true
        }
    }
    finally { $newPassword = $null }

    if ($createResult.Status -notin @(200, 201) -or $createResult.Body.type -ne 'success') {
        throw "El endpoint no confirmó la creación (HTTP $($createResult.Status)): $($createResult.Body.message)"
    }
    Write-Host "Cuenta creada por el backend: $Email (rol COCINA, activa)."

    $kitchenToken = Get-Login $newUserCredential 'COCINA'
    if (-not $kitchenToken) { throw 'El login de la nueva cuenta no devolvió JWT.' }
    Write-Host 'Verificación de login: JWT recibido y rol COCINA confirmado.'

    $cashierCredential = Get-Credential -Message 'Ingresa las credenciales de CAJERO para probar todos los permisos'
    if (-not $cashierCredential) { throw 'Se canceló la solicitud de credenciales CAJERO.' }
    Write-Host 'Ejecutando probar-permisos.ps1. Los pedidos y clientes temporales se limpiarán al terminar.'
    $global:FocarelaPermissionTestFailed = $false
    & (Join-Path $PSScriptRoot 'probar-permisos.ps1') `
        -BaseUrl $BaseUrl `
        -AdminCredential $adminCredential `
        -CajeroCredential $cashierCredential `
        -CocinaCredential $newUserCredential `
        -NoExit
    if ($global:FocarelaPermissionTestFailed) { exit 1 }
}
finally {
    $newPassword = $null
    $HttpClient.Dispose()
}
