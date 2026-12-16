param(
    [string]$BaseUrl = 'http://localhost:8080',
    [Parameter(Mandatory = $true)] [PSCredential]$AdminCredential,
    [Parameter(Mandatory = $true)] [PSCredential]$CajeroCredential,
    [Parameter(Mandatory = $true)] [PSCredential]$CocinaCredential,
    [switch]$NoExit
)

$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
$HttpClient = [System.Net.Http.HttpClient]::new()
$Results = [System.Collections.Generic.List[object]]::new()
$TestOrderIds = [System.Collections.Generic.List[string]]::new()
$TestProductIds = [System.Collections.Generic.List[string]]::new()
$Tokens = @{}
$ActiveProductId = $null
$LastPublicOrderStatus = 0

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
        [object]$Body,
        [hashtable]$Headers = @{}
    )

    $request = [System.Net.Http.HttpRequestMessage]::new(
        [System.Net.Http.HttpMethod]::new($Method), "$BaseUrl$Path")
    try {
        if ($Token) { [void]$request.Headers.TryAddWithoutValidation('Authorization', "Bearer $Token") }
        foreach ($name in $Headers.Keys) {
            [void]$request.Headers.TryAddWithoutValidation($name, [string]$Headers[$name])
        }
        if ($PSBoundParameters.ContainsKey('Body')) {
            $json = ConvertTo-Json -InputObject $Body -Depth 20 -Compress
            $request.Content = [System.Net.Http.StringContent]::new(
                $json, [Text.Encoding]::UTF8, 'application/json')
        }

        $response = $HttpClient.SendAsync($request).GetAwaiter().GetResult()
        try {
            $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            $parsed = $text
            if ($text) {
                try { $parsed = ConvertFrom-Json -InputObject $text } catch { }
            }
            return [pscustomobject]@{
                Status = [int]$response.StatusCode
                Body = $parsed
                Raw = $text
            }
        }
        finally { $response.Dispose() }
    }
    finally { $request.Dispose() }
}

function Add-Result([string]$Case, [string]$Expected, [int]$Actual, [bool]$Ok) {
    $Results.Add([pscustomobject]@{
        Caso = $Case
        'Código esperado' = $Expected
        'Código obtenido' = $Actual
        Resultado = if ($Ok) { 'OK' } else { 'FALLO' }
    })
}

function Test-Status($Response, [int[]]$Expected, [string]$Case, [string]$ExpectedText) {
    $ok = $Expected -contains [int]$Response.Status
    Add-Result $Case $ExpectedText ([int]$Response.Status) $ok
    return $ok
}

function Test-NumericOrderNumber($Value) {
    if ($null -eq $Value -or $Value -is [bool] -or $Value -isnot [ValueType]) { return $false }
    $parsed = 0L
    return [long]::TryParse([string]$Value, [ref]$parsed)
}

function Get-Token([PSCredential]$Credential, [string]$Role) {
    $password = Convert-SecureStringToPlainText $Credential.Password
    try {
        $response = Invoke-Api -Method POST -Path '/usuario/login' -Body @{
            correo = $Credential.UserName
            password = $password
        }
    }
    finally { $password = $null }

    $loginOk = $response.Status -eq 200 -and [bool]$response.Body.token
    Add-Result "Login ($Role)" '200 + JWT' $response.Status $loginOk
    if (-not $loginOk) {
        throw "Login de $Role falló (HTTP $($response.Status)). Verifica las credenciales."
    }
    $actualRole = ([string]$response.Body.rol).Trim().ToUpperInvariant()
    $roleOk = switch ($Role) {
        'ADMIN' { $actualRole -in @('ADMIN', 'ADMINISTRADOR'); break }
        'CAJERO' { $actualRole -eq 'CAJERO'; break }
        'COCINA' { $actualRole -in @('COCINA', 'COCINERO'); break }
    }
    Add-Result "Rol autenticado ($Role)" "200 + rol $Role" $response.Status ([bool]$roleOk)
    if (-not $roleOk) { throw "La credencial $Role autenticó con un rol distinto al esperado." }
    return [string]$response.Body.token
}

function New-TestOrder([string]$IdempotencyKey, [string]$Name = 'Cliente Prueba', [string]$Honeypot = '') {
    $key = if ($IdempotencyKey) { $IdempotencyKey } else { [guid]::NewGuid().ToString() }
    $phone = '9' + (Get-Random -Minimum 10000000 -Maximum 99999999)
    $response = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{
        'Idempotency-Key' = $key
    } -Body @{
        nombre = $Name
        telefono = $phone
        tipoEntrega = 'RECOJO'
        direccion = ''
        detalles = @(@{ idProducto = $ActiveProductId; cantidad = 1 })
        sitioWeb = $Honeypot
    }
    $script:LastPublicOrderStatus = [int]$response.Status
    if ($response.Status -ne 201 -or -not $response.Body.codigo) {
        throw "No se pudo crear un pedido temporal (HTTP $($response.Status)): $($response.Raw)"
    }
    $id = [string]$response.Body.codigo
    $TestOrderIds.Add($id)
    return $id
}

function New-TrackingTestOrder {
    $phone = '9' + (Get-Random -Minimum 10000000 -Maximum 99999999)
    $response = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{
        'Idempotency-Key' = [guid]::NewGuid().ToString()
    } -Body @{
        nombre = 'Cliente Seguimiento'
        telefono = $phone
        tipoEntrega = 'RECOJO'
        direccion = ''
        detalles = @(@{ idProducto = $ActiveProductId; cantidad = 1 })
        sitioWeb = ''
    }
    $script:LastPublicOrderStatus = [int]$response.Status
    if ($response.Status -ne 201 -or -not $response.Body.codigo -or -not $response.Body.numOrden) {
        throw "No se pudo crear el pedido temporal de seguimiento (HTTP $($response.Status)): $($response.Raw)"
    }
    $id = [string]$response.Body.codigo
    $TestOrderIds.Add($id)
    return [pscustomobject]@{
        Id = $id
        Telefono = $phone
        NumOrden = [int]$response.Body.numOrden
    }
}

function Get-TestOrderClientId([string]$Id) {
    try {
        $order = Invoke-Api -Method GET -Path "/pedido/buscar/$Id" -Token $Tokens.ADMIN
        if ($order.Status -eq 200) { return [string]$order.Body.idCliente }
    }
    catch { }
    return $null
}

function Remove-TestOrder([string]$Id) {
    $clientId = Get-TestOrderClientId $Id
    $orderDelete = Invoke-Api -Method DELETE -Path "/pedido/eliminar/$Id" -Token $Tokens.ADMIN
    $orderOk = $orderDelete.Status -in @(200, 404)
    Add-Result "Limpieza pedido $($Id.Substring(0, 8))" '200/404' $orderDelete.Status $orderOk

    if ($clientId) {
        $clientDelete = Invoke-Api -Method DELETE -Path "/cliente/eliminar/$clientId" -Token $Tokens.ADMIN
        $clientOk = $clientDelete.Status -in @(200, 404)
        Add-Result "Limpieza cliente $($clientId.Substring(0, 8))" '200/404' $clientDelete.Status $clientOk
    }
}

function Update-TestOrder([string]$Id, [string]$State, [string]$Token, [object]$Extra = @{}) {
    $body = @{ estado = $State }
    foreach ($key in $Extra.Keys) { $body[$key] = $Extra[$key] }
    return Invoke-Api -Method PUT -Path "/pedido/actualizar/$Id" -Token $Token -Body $body
}

function Test-ErrorJson($Response, [string]$MessageFragment = '') {
    $body = $Response.Body
    $hasShape = $body -and $body.type -eq 'error' -and $body.success -eq $false `
        -and $body.message -and $body.listMessage -and @($body.listMessage).Count -ge 1
    if ($MessageFragment) {
        $hasShape = $hasShape -and (([string]$body.message).Contains($MessageFragment) `
            -or (@($body.listMessage) -join ' ').Contains($MessageFragment))
    }
    return [bool]$hasShape
}

function Get-PedidoCount {
    $response = Invoke-Api -Method GET -Path '/pedido/listar' -Token $Tokens.ADMIN
    if ($response.Status -ne 200) { throw "No se pudo comprobar el total de pedidos (HTTP $($response.Status))." }
    return @($response.Body).Count
}

function New-PublicOrderBody([string]$Name, [string]$Honeypot, [string]$Phone) {
    return @{
        nombre = $Name
        telefono = $Phone
        tipoEntrega = 'RECOJO'
        direccion = ''
        detalles = @(@{ idProducto = $ActiveProductId; cantidad = 1 })
        sitioWeb = $Honeypot
    }
}

try {
    $Tokens.ADMIN = Get-Token $AdminCredential 'ADMIN'
    $Tokens.CAJERO = Get-Token $CajeroCredential 'CAJERO'
    $Tokens.COCINA = Get-Token $CocinaCredential 'COCINA'

    $unauthenticated = Invoke-Api -Method GET -Path '/pedido/listar'
    [void](Test-Status $unauthenticated @(401, 403) 'a) Pedidos sin token' '401/403')

    foreach ($role in @('ADMIN', 'CAJERO', 'COCINA')) {
        $response = Invoke-Api -Method GET -Path '/pedido/listar' -Token $Tokens[$role]
        [void](Test-Status $response @(200) "b) Consultar pedidos ($role)" '200')
    }

    $menu = Invoke-Api -Method GET -Path '/producto/listar'
    $menuOk = Test-Status $menu @(200) 'i) Menú público sin token' '200'
    if (-not $menuOk) { throw 'No se pudo consultar el menú público.' }
    $products = @($menu.Body)
    $active = $products | Where-Object { $_.estado -eq $true -or ([string]$_.estado).ToLowerInvariant() -eq 'true' } | Select-Object -First 1
    if (-not $active -or -not $active.idProducto) {
        Add-Result 'i) Menú contiene producto activo' 'al menos 1' 0 $false
        throw 'El menú público no devolvió ningún producto activo para los pedidos temporales.'
    }
    $ActiveProductId = [string]$active.idProducto
    Add-Result 'i) Menú contiene producto activo' 'al menos 1' 1 $true

    $streamAnonymous = Invoke-Api -Method GET -Path '/api/staff/pedidos/stream'
    Add-Result 'SSE: sin token' '401/403 JSON' $streamAnonymous.Status `
        ($streamAnonymous.Status -in @(401, 403) -and (Test-ErrorJson $streamAnonymous))

    $streamInvalid = Invoke-Api -Method GET -Path '/api/staff/pedidos/stream?token=not-a-jwt'
    Add-Result 'SSE: token inválido' '401 JSON' $streamInvalid.Status `
        ($streamInvalid.Status -eq 401 -and (Test-ErrorJson $streamInvalid))

    # Casos del endpoint público; el rate limit se omite para no agotar el cupo local.
    $beforeHoneypot = Get-PedidoCount
    $honeypotKey = [guid]::NewGuid().ToString()
    $honeypotResponse = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{ 'Idempotency-Key' = $honeypotKey } `
        -Body (New-PublicOrderBody 'Cliente Prueba' 'campo trampa' ('9' + (Get-Random -Minimum 10000000 -Maximum 99999999)))
    $honeypotNoOrder = (Get-PedidoCount) -eq $beforeHoneypot
    Add-Result 'Pedido público: honeypot lleno' '400 JSON genérico; sin pedido' $honeypotResponse.Status `
        ($honeypotResponse.Status -eq 400 -and (Test-ErrorJson $honeypotResponse 'No se pudo procesar') -and $honeypotNoOrder)

    $beforeInvalidName = Get-PedidoCount
    $invalidNameResponse = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{ 'Idempotency-Key' = [guid]::NewGuid().ToString() } `
        -Body (New-PublicOrderBody 'Cliente 123' '' ('9' + (Get-Random -Minimum 10000000 -Maximum 99999999)))
    $invalidNameNoOrder = (Get-PedidoCount) -eq $beforeInvalidName
    Add-Result 'Pedido público: nombre inválido' '400 JSON validación; sin pedido' $invalidNameResponse.Status `
        ($invalidNameResponse.Status -eq 400 -and (Test-ErrorJson $invalidNameResponse 'Ingresa un nombre válido de hasta 100 caracteres') -and $invalidNameNoOrder)

    $largeBody = @{ payload = ('x' * 17000) }
    $tooLargeResponse = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{ 'Idempotency-Key' = [guid]::NewGuid().ToString() } -Body $largeBody
    Add-Result 'Pedido público: body sobre el límite' '413 JSON error' $tooLargeResponse.Status `
        ($tooLargeResponse.Status -eq 413 -and (Test-ErrorJson $tooLargeResponse 'demasiado grande'))

    $duplicateKey = [guid]::NewGuid().ToString()
    $duplicateBody = New-PublicOrderBody 'Cliente Prueba' '' ('9' + (Get-Random -Minimum 10000000 -Maximum 99999999))
    $duplicateFirst = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{ 'Idempotency-Key' = $duplicateKey } -Body $duplicateBody
    if ($duplicateFirst.Status -eq 201 -and $duplicateFirst.Body.codigo) {
        $TestOrderIds.Add([string]$duplicateFirst.Body.codigo)
        $firstHasNumOrden = Test-NumericOrderNumber $duplicateFirst.Body.numOrden
        Add-Result 'Pedido público: 201 incluye numOrden numérico' '201 + numOrden numérico' $duplicateFirst.Status $firstHasNumOrden

        $duplicateSecond = Invoke-Api -Method POST -Path '/api/publico/pedidos' -Headers @{ 'Idempotency-Key' = $duplicateKey } -Body $duplicateBody
        $sameCode = $duplicateSecond.Status -eq 201 -and $duplicateSecond.Body.codigo -eq $duplicateFirst.Body.codigo
        $sameNumOrden = $duplicateSecond.Status -eq 201 `
            -and (Test-NumericOrderNumber $duplicateSecond.Body.numOrden) `
            -and $duplicateSecond.Body.numOrden -eq $duplicateFirst.Body.numOrden
        Add-Result 'Pedido público: repetición conserva numOrden' '201 + mismo numOrden' $duplicateSecond.Status $sameNumOrden

        $listAfterDuplicate = Invoke-Api -Method GET -Path '/pedido/listar' -Token $Tokens.ADMIN
        $matchingOrders = @($listAfterDuplicate.Body | Where-Object { [string]$_.idPedido -eq [string]$duplicateFirst.Body.codigo }).Count
        Add-Result 'Pedido público: Idempotency-Key repetida no duplica' '201 mismo código; 1 pedido' $duplicateSecond.Status `
            ($sameCode -and $matchingOrders -eq 1)
    }
    else {
        Add-Result 'Pedido público: primera solicitud idempotente' '201' $duplicateFirst.Status $false
        throw "No se pudo crear el pedido temporal idempotente (HTTP $($duplicateFirst.Status)): $($duplicateFirst.Raw)"
    }

    # Producto inactivo temporal: invisible en rutas públicas y visible para ADMIN.
    $categoriesResponse = Invoke-Api -Method GET -Path '/categoria/listar'
    $category = @($categoriesResponse.Body) | Select-Object -First 1
    if ($categoriesResponse.Status -ne 200 -or -not $category.idCategoria) {
        Add-Result 'Menú: obtener categoría para producto temporal' '200 + categoría' $categoriesResponse.Status $false
        throw 'No se pudo obtener una categoría para crear el producto temporal.'
    }
    $testProductName = 'Prueba Menu ' + [guid]::NewGuid().ToString('N').Substring(0, 8)
    $createProduct = Invoke-Api -Method POST -Path '/producto/insertar' -Token $Tokens.ADMIN -Body @{
        idCategoria = [string]$category.idCategoria
        nombre = $testProductName
        descripcion = 'Producto temporal para probar visibilidad pública.'
        precio = 1
        imagen = ''
        estado = $false
    }
    $createdProductId = [string]$createProduct.Body.idProducto
    $productCreated = $createProduct.Status -eq 200 -and $createdProductId -and $createProduct.Body.estado -eq $false
    Add-Result 'Menú: crear producto inactivo temporal' '200 + inactivo' $createProduct.Status ([bool]$productCreated)
    if (-not $productCreated) { throw "No se pudo crear el producto temporal (HTTP $($createProduct.Status)): $($createProduct.Raw)" }
    $TestProductIds.Add($createdProductId)

    $publicList = Invoke-Api -Method GET -Path '/producto/listar'
    $publicListHasInactive = @($publicList.Body | Where-Object { [string]$_.idProducto -eq $createdProductId }).Count -gt 0
    Add-Result 'Menú: inactivo oculto de listar' '200 y no aparece' $publicList.Status ($publicList.Status -eq 200 -and -not $publicListHasInactive)

    $encodedName = [uri]::EscapeDataString($testProductName)
    $publicSearch = Invoke-Api -Method GET -Path "/producto/buscar?nombre=$encodedName"
    $searchHasInactive = @($publicSearch.Body | Where-Object { [string]$_.idProducto -eq $createdProductId }).Count -gt 0
    Add-Result 'Menú: inactivo oculto de búsqueda' '200 y no aparece' $publicSearch.Status ($publicSearch.Status -eq 200 -and -not $searchHasInactive)

    $publicCategory = Invoke-Api -Method GET -Path "/producto/categoria/$([uri]::EscapeDataString([string]$category.idCategoria))"
    $categoryHasInactive = @($publicCategory.Body | Where-Object { [string]$_.idProducto -eq $createdProductId }).Count -gt 0
    Add-Result 'Menú: inactivo oculto por categoría' '200 y no aparece' $publicCategory.Status ($publicCategory.Status -eq 200 -and -not $categoryHasInactive)

    $publicById = Invoke-Api -Method GET -Path "/producto/buscar/$([uri]::EscapeDataString($createdProductId))"
    [void](Test-Status $publicById @(404) 'Menú: ID inactivo sin token' '404')

    $adminProducts = Invoke-Api -Method GET -Path '/producto/admin/listar' -Token $Tokens.ADMIN
    $adminHasInactive = @($adminProducts.Body | Where-Object { [string]$_.idProducto -eq $createdProductId -and $_.estado -eq $false }).Count -gt 0
    Add-Result 'Menú: inactivo visible en lista ADMIN' '200 y aparece' $adminProducts.Status ($adminProducts.Status -eq 200 -and $adminHasInactive)

    $trackingOrder = New-TrackingTestOrder
    Add-Result 'i) POST pedido público sin token' '201' $LastPublicOrderStatus ($LastPublicOrderStatus -eq 201)
    $trackingPath = '/api/publico/pedidos/seguimiento?numOrden={0}&telefono={1}' -f `
        $trackingOrder.NumOrden, [uri]::EscapeDataString($trackingOrder.Telefono)
    $trackingResponse = Invoke-Api -Method GET -Path $trackingPath
    $trackingFields = @('numOrden', 'estado', 'tipoEntrega', 'fecha')
    $actualFields = @($trackingResponse.Body.PSObject.Properties.Name)
    $trackingShapeOk = $trackingResponse.Status -eq 200 `
        -and (Test-NumericOrderNumber $trackingResponse.Body.numOrden) `
        -and @($trackingFields | Where-Object { $_ -notin $actualFields }).Count -eq 0 `
        -and @($actualFields | Where-Object { $_ -in @('codigo', 'idPedido', 'nombre', 'telefono', 'direccion') }).Count -eq 0
    Add-Result 'Seguimiento por número y teléfono' '200; campos mínimos sin UUID/PII' `
        $trackingResponse.Status ([bool]$trackingShapeOk)

    $wrongPhone = $trackingOrder.Telefono.Substring(0, 8) + `
        $(if ($trackingOrder.Telefono.EndsWith('0')) { '1' } else { '0' })
    $wrongPhonePath = '/api/publico/pedidos/seguimiento?numOrden={0}&telefono={1}' -f `
        $trackingOrder.NumOrden, [uri]::EscapeDataString($wrongPhone)
    $wrongPhoneResponse = Invoke-Api -Method GET -Path $wrongPhonePath
    [void](Test-Status $wrongPhoneResponse @(404) 'Seguimiento: teléfono incorrecto' '404 genérico')

    $unknownPath = '/api/publico/pedidos/seguimiento?numOrden={0}&telefono={1}' -f `
        ($trackingOrder.NumOrden + 1000000), [uri]::EscapeDataString($trackingOrder.Telefono)
    $unknownResponse = Invoke-Api -Method GET -Path $unknownPath
    $sameNotFound = $unknownResponse.Status -eq 404 -and $wrongPhoneResponse.Status -eq 404 `
        -and [string]$unknownResponse.Body.message -eq [string]$wrongPhoneResponse.Body.message
    Add-Result 'Seguimiento: teléfono incorrecto indistinguible de inexistente' `
        'mismo 404 genérico' $unknownResponse.Status ([bool]$sameNotFound)

    $malformedResponse = Invoke-Api -Method GET -Path '/api/publico/pedidos/seguimiento?numOrden=abc&telefono=987654321'
    [void](Test-Status $malformedResponse @(400) 'Seguimiento: formato inválido' '400 JSON')

    $deleteOrder = New-TestOrder
    $deleteClientId = Get-TestOrderClientId $deleteOrder
    $responseKitchen = Invoke-Api -Method DELETE -Path "/pedido/eliminar/$deleteOrder" -Token $Tokens.COCINA
    [void](Test-Status $responseKitchen @(403) 'c) COCINA borra pedido' '403')
    $responseCashier = Invoke-Api -Method DELETE -Path "/pedido/eliminar/$deleteOrder" -Token $Tokens.CAJERO
    [void](Test-Status $responseCashier @(403) 'c) CAJERO borra pedido' '403')
    $responseAdmin = Invoke-Api -Method DELETE -Path "/pedido/eliminar/$deleteOrder" -Token $Tokens.ADMIN
    [void](Test-Status $responseAdmin @(200) 'c) ADMIN borra pedido propio' '200')
    if ($responseAdmin.Status -eq 200) {
        [void]$TestOrderIds.Remove($deleteOrder)
        if ($deleteClientId) {
            $clientDelete = Invoke-Api -Method DELETE -Path "/cliente/eliminar/$deleteClientId" -Token $Tokens.ADMIN
            Add-Result 'Limpieza cliente de prueba c)' '200' $clientDelete.Status ($clientDelete.Status -eq 200)
        }
    }

    $kitchenOrder = New-TestOrder
    $response = Update-TestOrder $kitchenOrder 'En cocina' $Tokens.COCINA
    $stepOneOk = Test-Status $response @(200) 'd) COCINA: Pendiente → En cocina' '200'
    if ($stepOneOk) {
        $response = Update-TestOrder $kitchenOrder 'Listo' $Tokens.COCINA
        $stepTwoOk = Test-Status $response @(200) 'd) COCINA: En cocina → Listo' '200'
    }
    else {
        Add-Result 'd) COCINA: En cocina → Listo' '200' 0 $false
        $stepTwoOk = $false
    }
    if ($stepTwoOk) {
        $response = Update-TestOrder $kitchenOrder 'Entregado' $Tokens.COCINA
        [void](Test-Status $response @(403) 'e) COCINA intenta Entregado' '403')
        $response = Update-TestOrder $kitchenOrder 'Entregado' $Tokens.CAJERO
        [void](Test-Status $response @(409) 'f) CAJERO: pedido impago no se entrega' '409 (venta pagada obligatoria)')
    }
    else {
        Add-Result 'e) COCINA intenta Entregado' '403' 0 $false
        Add-Result 'f) CAJERO: pedido impago no se entrega' '409 (venta pagada obligatoria)' 0 $false
    }

    $editOrder = New-TestOrder
    $response = Update-TestOrder $editOrder 'En cocina' $Tokens.CAJERO
    [void](Test-Status $response @(403) 'g) CAJERO: Pendiente → En cocina' '403')
    $response = Invoke-Api -Method POST -Path '/pedido/insertar' -Token $Tokens.COCINA -Body @{}
    [void](Test-Status $response @(403) 'h) COCINA crea pedido manual' '403')
    $response = Update-TestOrder $editOrder 'Pendiente' $Tokens.COCINA @{ referencia = 'edición no autorizada' }
    [void](Test-Status $response @(403) 'h) COCINA edita pedido manual' '403')
    $response = Invoke-Api -Method POST -Path '/producto/insertar' -Token $Tokens.COCINA -Body @{}
    [void](Test-Status $response @(403) 'h) COCINA escribe productos' '403')

}
catch {
    Add-Result 'Preparación o ejecución' 'sin error' 0 $false
    Write-Warning $_.Exception.Message
}
finally {
    if ($Tokens.ADMIN) {
        foreach ($id in @($TestProductIds.ToArray())) {
            try {
                $deleteProduct = Invoke-Api -Method DELETE -Path "/producto/eliminar/$id" -Token $Tokens.ADMIN
                Add-Result "Limpieza producto $($id.Substring(0, 8))" '200 (baja lógica)' $deleteProduct.Status ($deleteProduct.Status -eq 200)
            }
            catch {
                Add-Result "Limpieza producto $($id.Substring(0, 8))" '200 (baja lógica)' 0 $false
                Write-Warning "No se pudo dar de baja el producto temporal $id."
            }
        }
        foreach ($id in @($TestOrderIds.ToArray())) {
            try {
                Remove-TestOrder $id
            }
            catch {
                Add-Result "Limpieza pedido $($id.Substring(0, 8))" '200/404' 0 $false
                Write-Warning "No se pudo limpiar el pedido temporal $id ni su cliente asociado. Revisa el panel."
            }
        }
    }
    $HttpClient.Dispose()
}

$encabezado = 'CASO | ESPERADO | OBTENIDO | RESULTADO'
$lineasResultado = @($encabezado) + @($Results | ForEach-Object {
    '{0,-54} | {1,-26} | {2,-14} | {3}' -f $_.Caso, $_.'Código esperado', $_.'Código obtenido', $_.Resultado
})
$rutaResultado = Join-Path $PSScriptRoot 'resultado-permisos.txt'
[System.IO.File]::WriteAllLines($rutaResultado, [string[]]$lineasResultado, [System.Text.UTF8Encoding]::new($false))
$lineasResultado | Write-Output
$hasFailures = @($Results | Where-Object Resultado -eq 'FALLO').Count -gt 0
if ($NoExit) {
    $global:FocarelaPermissionTestFailed = $hasFailures
    return
}
if ($hasFailures) { exit 1 }
exit 0
