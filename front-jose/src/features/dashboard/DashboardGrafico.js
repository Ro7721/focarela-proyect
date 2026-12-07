import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { EstadoVacio } from "./DashboardComponentes";
import { soles } from "./dashboardUtils";
import DashboardTablaVentas from "./DashboardTablaVentas";
import DashboardGraficoTitulo from "./DashboardGraficoTitulo";

export default function DashboardGrafico({ puedeVerVentas, ventasCargadas, cargando, totalSemana, ventasPorDia }) {
  return <>          {/* GRÁFICO DE VENTAS */}

          {puedeVerVentas && (
            <article className="card chart-card">
              <DashboardGraficoTitulo />

              {!ventasCargadas && cargando ? (
                <EstadoVacio
                  titulo="Cargando ventas"
                  descripcion="Obteniendo información del servidor."
                  icono="reloj"
                >
                  <span className="dashboard-spinner" />
                </EstadoVacio>

              ) : !ventasCargadas ? (
                <EstadoVacio
                  titulo="Ventas no disponibles"
                  descripcion="No se pudo obtener la información de ventas."
                  icono="alerta"
                />

              ) : totalSemana === 0 ? (
                <EstadoVacio
                  titulo="Sin ventas pagadas"
                  descripcion="No hay ventas pagadas con importe positivo en los últimos siete días."
                  icono="grafico"
                />

              ) : (
                <>
                  <div className="chart-summary">
                    <span>Total del periodo</span>

                    <strong>
                      {soles(totalSemana)}
                    </strong>
                  </div>

                  <div
                    className="chart-container"
                    role="img"
                    aria-label={`Gráfico de ventas de los últimos siete días. Total ${soles(totalSemana)}`}
                  >
                    <ResponsiveContainer
                      width="100%"
                      height={245}
                    >
                      <BarChart
                        data={ventasPorDia}
                        margin={{
                          top: 12,
                          right: 8,
                          bottom: 8,
                          left: 0
                        }}
                      >
                        <defs>
                          <linearGradient
                            id="dashboardOrangeBar"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#F97316"
                            />

                            <stop
                              offset="100%"
                              stopColor="#C62828"
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          stroke="#E9E5E1"
                          strokeDasharray="4 4"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="dia"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 12,
                            fill: "#667085"
                          }}
                        />

                        <YAxis
                          width={65}
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 11,
                            fill: "#667085"
                          }}
                          tickFormatter={(valor) =>
                            `S/ ${valor}`
                          }
                        />

                        <Tooltip
                          formatter={(valor) => [
                            soles(valor),
                            "Ventas pagadas"
                          ]}
                          labelFormatter={(dia) =>
                            `Fecha: ${dia}`
                          }
                          cursor={{
                            fill: "#FFF3E8"
                          }}
                          contentStyle={{
                            borderRadius: 10,
                            border: "1px solid #E5E7EB",
                            boxShadow:
                              "0 4px 15px rgba(0,0,0,.08)"
                          }}
                        />

                        <Bar
                          dataKey="ventas"
                          fill="url(#dashboardOrangeBar)"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={38}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <DashboardTablaVentas ventasPorDia={ventasPorDia} />
                </>
              )}
            </article>
          )}

  </>;
}
