package com.staniskhan.functionapp;

import android.os.Bundle;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

/**
 * Отдельный экран с увеличенным графиком функции и параметрами расчёта.
 */
public class GraphActivity extends AppCompatActivity {

    public static final String EXTRA_A = "a";
    public static final String EXTRA_B = "b";
    public static final String EXTRA_X = "x";
    public static final String EXTRA_Y = "y";

    private GestureDetector gestureDetector;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_graph);
        applyInsets(findViewById(R.id.graphRoot));

        View root = findViewById(R.id.graphRoot);
        TextView tvSubtitle = findViewById(R.id.tvGraphSubtitle);
        TextView tvParams = findViewById(R.id.tvGraphParams);
        ParabolaView parabolaFull = findViewById(R.id.parabolaFull);

        double a = getIntent().getDoubleExtra(EXTRA_A, 1.0);
        double b = getIntent().getDoubleExtra(EXTRA_B, 2.0);
        double x = getIntent().getDoubleExtra(EXTRA_X, 3.0);
        double y = getIntent().getDoubleExtra(EXTRA_Y, Double.NaN);
        if (!Double.isFinite(y)) {
            y = FunctionCalculator.calculate(a, b, x).y;
        }
        if (!Double.isFinite(y)) {
            y = Double.NaN;
        }

        String aText = FunctionCalculator.formatPlain(a);
        String bText = FunctionCalculator.formatPlain(b);
        String xText = FunctionCalculator.formatPlain(x);
        String yText = FunctionCalculator.format(y, 4);
        String formula = FunctionCalculator.formula(a, b);

        tvSubtitle.setText(formula + " · точка (" + xText + "; " + yText + ")");
        String params = "Формула: " + formula
                + "\na = " + aText + ", b = " + bText + ", x = " + xText
                + "\ny = a·x² + b·x = " + yText
                + "\nТочка на графике: (" + xText + "; " + yText + ")";
        tvParams.setText(params);

        parabolaFull.setFunction(a, b, x, y);
        parabolaFull.setAlpha(0f);
        parabolaFull.setScaleX(0.94f);
        parabolaFull.setScaleY(0.94f);
        parabolaFull.animate()
                .alpha(1f)
                .scaleX(1f)
                .scaleY(1f)
                .setDuration(450)
                .setInterpolator(new DecelerateInterpolator())
                .start();

        findViewById(R.id.btnGraphBack).setOnClickListener(v -> finish());
        gestureDetector = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override
            public boolean onDown(MotionEvent e) {
                return true;
            }

            @Override
            public boolean onFling(MotionEvent e1, MotionEvent e2, float velocityX, float velocityY) {
                if (e1 == null || e2 == null) {
                    return false;
                }
                float dx = e2.getX() - e1.getX();
                float dy = e2.getY() - e1.getY();
                if (dx > 140f && Math.abs(dx) > Math.abs(dy) && Math.abs(velocityX) > 250f) {
                    finish();
                    return true;
                }
                return false;
            }
        });
    }

    private void applyInsets(View root) {
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        if (gestureDetector != null) {
            gestureDetector.onTouchEvent(ev);
        }
        return super.dispatchTouchEvent(ev);
    }
}
