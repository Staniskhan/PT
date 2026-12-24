package com.staniskhan.functionapp;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.View;

import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

/**
 * Пользовательское представление для построения графика y = a * x^2 + b * x
 * с отметкой точки (x; y). Дополнительный балл за графику.
 */
public class ParabolaView extends View {

    private final Paint gridPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint axisPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint curvePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pointFillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint pointStrokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint labelHaloPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint hintPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path curvePath = new Path();

    private final float density;
    private boolean hasFunction = true;
    private double a = 1.0;
    private double b = 2.0;
    private double markX = Double.NaN;
    private double markY = Double.NaN;

    public ParabolaView(Context context) {
        super(context);
        density = getResources().getDisplayMetrics().density;
        init();
    }

    public ParabolaView(Context context, @Nullable AttributeSet attrs) {
        super(context, attrs);
        density = getResources().getDisplayMetrics().density;
        init();
    }

    public ParabolaView(Context context, @Nullable AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        density = getResources().getDisplayMetrics().density;
        init();
    }

    private void init() {
        gridPaint.setColor(ContextCompat.getColor(getContext(), R.color.grid));
        gridPaint.setStrokeWidth(dp(1f));
        gridPaint.setStyle(Paint.Style.STROKE);

        axisPaint.setColor(ContextCompat.getColor(getContext(), R.color.axis));
        axisPaint.setStrokeWidth(dp(1.4f));
        axisPaint.setStyle(Paint.Style.STROKE);

        curvePaint.setColor(ContextCompat.getColor(getContext(), R.color.blue));
        curvePaint.setStrokeWidth(dp(2.6f));
        curvePaint.setStyle(Paint.Style.STROKE);
        curvePaint.setStrokeCap(Paint.Cap.ROUND);
        curvePaint.setStrokeJoin(Paint.Join.ROUND);

        pointFillPaint.setColor(ContextCompat.getColor(getContext(), R.color.accent));
        pointFillPaint.setStyle(Paint.Style.FILL);

        pointStrokePaint.setColor(ContextCompat.getColor(getContext(), R.color.white));
        pointStrokePaint.setStrokeWidth(dp(2f));
        pointStrokePaint.setStyle(Paint.Style.STROKE);

        textPaint.setColor(ContextCompat.getColor(getContext(), R.color.text_secondary));
        textPaint.setTextSize(sp(10f));

        labelHaloPaint.setColor(ContextCompat.getColor(getContext(), R.color.card_bg));
        labelHaloPaint.setStrokeWidth(dp(3.5f));
        labelHaloPaint.setStyle(Paint.Style.STROKE);
        labelHaloPaint.setTextSize(sp(10f));
        labelHaloPaint.setStrokeJoin(Paint.Join.ROUND);

        hintPaint.setColor(ContextCompat.getColor(getContext(), R.color.muted));
        hintPaint.setTextSize(sp(13f));
        hintPaint.setTextAlign(Paint.Align.CENTER);
    }

    public void setFunction(double a, double b, double markX, double markY) {
        this.a = a;
        this.b = b;
        this.markX = markX;
        this.markY = markY;
        this.hasFunction = Double.isFinite(a) && Double.isFinite(b);
        invalidate();
    }

    public void clearGraph() {
        this.hasFunction = false;
        this.markX = Double.NaN;
        this.markY = Double.NaN;
        invalidate();
    }

    private float dp(float value) {
        return value * density;
    }

    private float sp(float value) {
        return value * getResources().getDisplayMetrics().scaledDensity;
    }

    private double f(double x) {
        return a * x * x + b * x;
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float width = getWidth();
        float height = getHeight();
        if (width <= 0 || height <= 0) {
            return;
        }

        if (!hasFunction) {
            canvas.drawText("Введите коэффициенты a и b", width / 2f, height / 2f, hintPaint);
            return;
        }

        float left = dp(40f);
        float right = width - dp(14f);
        float top = dp(14f);
        float bottom = height - dp(28f);
        if (right <= left || bottom <= top) {
            return;
        }

        double xMin;
        double xMax;
        if (Double.isFinite(markX)) {
            double half = Math.max(5.0, Math.abs(markX) * 0.35 + 2.0);
            xMin = markX - half;
            xMax = markX + half;
        } else {
            xMin = -5.0;
            xMax = 5.0;
        }

        double yMin = Double.POSITIVE_INFINITY;
        double yMax = Double.NEGATIVE_INFINITY;
        double[] candidates = new double[4];
        candidates[0] = f(xMin);
        candidates[1] = f(xMax);
        int count = 2;
        if (Math.abs(a) > 1e-12) {
            double vertexX = -b / (2.0 * a);
            if (vertexX >= xMin && vertexX <= xMax) {
                candidates[count++] = f(vertexX);
            }
        }
        if (Double.isFinite(markY)) {
            candidates[count++] = markY;
        }
        for (int i = 0; i < count; i++) {
            double value = candidates[i];
            if (!Double.isFinite(value)) {
                canvas.drawText("Числа слишком велики для графика", width / 2f, height / 2f, hintPaint);
                return;
            }
            yMin = Math.min(yMin, value);
            yMax = Math.max(yMax, value);
        }
        if (!Double.isFinite(yMin) || !Double.isFinite(yMax)) {
            canvas.drawText("Числа слишком велики для графика", width / 2f, height / 2f, hintPaint);
            return;
        }
        double ySpan = yMax - yMin;
        if (ySpan < 1e-9) {
            ySpan = 1.0;
        }
        yMin -= ySpan * 0.15;
        yMax += ySpan * 0.15;

        // Сетка
        int gridLines = 8;
        for (int i = 0; i <= gridLines; i++) {
            float px = left + (right - left) * i / gridLines;
            canvas.drawLine(px, top, px, bottom, gridPaint);
            float py = top + (bottom - top) * i / gridLines;
            canvas.drawLine(left, py, right, py, gridPaint);
        }

        // Оси, если ноль попадает в видимый диапазон
        if (xMin <= 0 && xMax >= 0) {
            float zeroX = mapX(0.0, xMin, xMax, left, right);
            canvas.drawLine(zeroX, top, zeroX, bottom, axisPaint);
        }
        if (yMin <= 0 && yMax >= 0) {
            float zeroY = mapY(0.0, yMin, yMax, top, bottom);
            canvas.drawLine(left, zeroY, right, zeroY, axisPaint);
        }

        // Подписи по горизонтальной оси
        textPaint.setTextAlign(Paint.Align.CENTER);
        for (int i = 0; i <= 4; i++) {
            double value = xMin + (xMax - xMin) * i / 4.0;
            float px = left + (right - left) * i / 4f;
            String label = FunctionCalculator.format(value, 1);
            canvas.drawText(label, px, height - dp(8f), textPaint);
        }
        textPaint.setTextAlign(Paint.Align.LEFT);
        canvas.drawText("x", right - dp(10f), top + dp(10f), textPaint);
        canvas.drawText("y", dp(8f), top + dp(10f), textPaint);

        // Кривая
        curvePath.reset();
        int samples = 240;
        for (int i = 0; i <= samples; i++) {
            double x = xMin + (xMax - xMin) * i / samples;
            double y = f(x);
            float px = mapX(x, xMin, xMax, left, right);
            float py = mapY(y, yMin, yMax, top, bottom);
            if (i == 0) {
                curvePath.moveTo(px, py);
            } else {
                curvePath.lineTo(px, py);
            }
        }
        canvas.drawPath(curvePath, curvePaint);

        // Отмеченная точка (x; y)
        if (Double.isFinite(markX) && Double.isFinite(markY)) {
            float px = mapX(markX, xMin, xMax, left, right);
            float py = mapY(markY, yMin, yMax, top, bottom);
            canvas.drawCircle(px, py, dp(7f), pointStrokePaint);
            canvas.drawCircle(px, py, dp(4.6f), pointFillPaint);

            String label = "(" + FunctionCalculator.formatPlain(markX) + "; "
                    + FunctionCalculator.format(markY, 2) + ")";
            float textWidth = textPaint.measureText(label);
            float labelX = px + dp(10f);
            if (labelX + textWidth > right) {
                labelX = px - dp(10f) - textWidth;
            }
            if (labelX < left) {
                labelX = left;
            }
            float labelY = py - dp(10f);
            if (labelY < top + dp(10f)) {
                labelY = py + dp(20f);
            }
            canvas.drawText(label, labelX, labelY, labelHaloPaint);
            canvas.drawText(label, labelX, labelY, textPaint);
        }
    }

    private float mapX(double x, double xMin, double xMax, float left, float right) {
        return (float) (left + (x - xMin) / (xMax - xMin) * (right - left));
    }

    private float mapY(double y, double yMin, double yMax, float top, float bottom) {
        return (float) (bottom - (y - yMin) / (yMax - yMin) * (bottom - top));
    }
}
