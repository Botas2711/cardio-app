import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { AppTheme } from '../core/theme';

interface HeartRateChartProps {
  dataPoints?: number[];
  height?: number;
  showDot?: boolean;
}

const MAX_CHART_POINTS = 28;
const DEFAULT_CHART_HEIGHT = 130;

export const HeartRateChart: React.FC<HeartRateChartProps> = ({
  dataPoints = [],
  height = DEFAULT_CHART_HEIGHT,
  showDot = true,
}) => {
  const screenWidth = Dimensions.get('window').width;
  const chartWidth = Math.max(screenWidth - 72, 280);

  if (!dataPoints || dataPoints.length === 0) {
    return (
      <View style={[styles.container, styles.emptyContainer, { height }]}>
        <Text style={styles.emptyText}>Sin suficientes mediciones para trazar la curva</Text>
      </View>
    );
  }

  // Filtrar valores válidos numéricos mayores a cero
  const validPoints = dataPoints.filter((val) => typeof val === 'number' && !isNaN(val) && val > 0);

  if (validPoints.length === 0) {
    return (
      <View style={[styles.container, styles.emptyContainer, { height }]}>
        <Text style={styles.emptyText}>Sin suficientes mediciones para trazar la curva</Text>
      </View>
    );
  }

  // Si solo hay una medición, duplicar para trazar una línea horizontal de referencia
  let samplePoints = validPoints.length === 1 ? [validPoints[0], validPoints[0]] : validPoints;

  // Si hay más de MAX_CHART_POINTS mediciones, realizar muestreo uniforme para no sobrecargar el canvas nativo de Android
  if (samplePoints.length > MAX_CHART_POINTS) {
    const downsampled: number[] = [];
    const step = (samplePoints.length - 1) / (MAX_CHART_POINTS - 1);
    for (let index = 0; index < MAX_CHART_POINTS; index++) {
      const pointIndex = Math.min(samplePoints.length - 1, Math.round(index * step));
      downsampled.push(samplePoints[pointIndex]);
    }
    samplePoints = downsampled;
  }

  const minVal = Math.min(...samplePoints);
  const maxVal = Math.max(...samplePoints);
  const valRange = maxVal - minVal;

  const points = samplePoints.map((value, index) => {
    const x = (index / (samplePoints.length - 1)) * (chartWidth - 20) + 10;
    // Si todos los valores son iguales, centrar la línea verticalmente
    const y = valRange === 0
      ? height / 2
      : height - 20 - ((value - minVal) / valRange) * (height - 40);
    return { x, y };
  });

  // Construir comando SVG Path suave usando curvas de Bezier cúbicas
  let pathD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const currentPoint = points[i];
    const nextPoint = points[i + 1];
    const controlX1 = currentPoint.x + (nextPoint.x - currentPoint.x) / 2;
    const controlY1 = currentPoint.y;
    const controlX2 = currentPoint.x + (nextPoint.x - currentPoint.x) / 2;
    const controlY2 = nextPoint.y;
    pathD += ` C ${controlX1.toFixed(1)} ${controlY1.toFixed(1)}, ${controlX2.toFixed(1)} ${controlY2.toFixed(1)}, ${nextPoint.x.toFixed(1)} ${nextPoint.y.toFixed(1)}`;
  }

  const lastPoint = points[points.length - 1];

  return (
    <View style={[styles.container, { height }]}>
      <Svg width={chartWidth} height={height} viewBox={`0 0 ${chartWidth} ${height}`}>
        <Path
          d={pathD}
          fill="none"
          stroke={AppTheme.colors.primary}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {showDot && (
          <Circle
            cx={lastPoint.x}
            cy={lastPoint.y}
            r="4.5"
            fill={AppTheme.colors.primary}
          />
        )}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  emptyContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: AppTheme.borderRadius.medium,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  emptyText: {
    fontSize: 12,
    color: AppTheme.colors.mutedText,
    fontStyle: 'italic',
  },
});
