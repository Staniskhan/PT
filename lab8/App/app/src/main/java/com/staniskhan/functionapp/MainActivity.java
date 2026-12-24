package com.staniskhan.functionapp;

import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.view.inputmethod.InputMethodManager;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.RadioGroup;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.google.android.material.card.MaterialCardView;

/**
 * Главный экран: ввод a, b, x, выбор параметров и вычисление y = a * x^2 + b * x.
 */
public class MainActivity extends AppCompatActivity {

    private static final float SWIPE_THRESHOLD = 140f;
    private static final float SWIPE_VELOCITY = 250f;
    private static final float SWIPE_DOWN_VELOCITY = 650f;

    private EditText etA;
    private EditText etB;
    private EditText etX;
    private CheckBox cbPositive;
    private CheckBox cbShowGraph;
    private RadioGroup rgPrecision;
    private TextView tvError;
    private TextView tvResultValue;
    private TextView tvResultFormula;
    private TextView tvResultSteps;
    private MaterialCardView cardGraph;
    private View resultBox;
    private ParabolaView parabolaPreview;
    private Spinner spinnerExamples;

    private GestureDetector gestureDetector;
    private boolean updatingFields = false;
    private FunctionCalculator.Result lastResult;
    private double lastA;
    private double lastB;
    private double lastX;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        applyInsets(findViewById(R.id.mainRoot));
        initViews();
        setupSpinner();
        setupListeners();
        setupGestures();
        updatePreview();
    }

    private void applyInsets(View root) {
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });
    }

    private void initViews() {
        etA = findViewById(R.id.etA);
        etB = findViewById(R.id.etB);
        etX = findViewById(R.id.etX);
        cbPositive = findViewById(R.id.cbPositive);
        cbShowGraph = findViewById(R.id.cbShowGraph);
        rgPrecision = findViewById(R.id.rgPrecision);
        tvError = findViewById(R.id.tvError);
        tvResultValue = findViewById(R.id.tvResultValue);
        tvResultFormula = findViewById(R.id.tvResultFormula);
        tvResultSteps = findViewById(R.id.tvResultSteps);
        cardGraph = findViewById(R.id.cardGraph);
        resultBox = findViewById(R.id.resultBox);
        parabolaPreview = findViewById(R.id.parabolaPreview);
        spinnerExamples = findViewById(R.id.spinnerExamples);
    }

    private void setupSpinner() {
        ArrayAdapter<CharSequence> adapter = ArrayAdapter.createFromResource(
                this, R.array.examples, android.R.layout.simple_spinner_item);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spinnerExamples.setAdapter(adapter);
        spinnerExamples.setSelection(0);
        spinnerExamples.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override
            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {
                if (updatingFields) {
                    return;
                }
                if (position == 0) {
                    fillFields("1", "2", "3");
                } else if (position == 1) {
                    fillFields("-2", "5", "4");
                } else if (position == 2) {
                    fillFields("0,5", "-3", "2");
                } else if (position == 3) {
                    fillFields("1", "0", "-3");
                }
            }

            @Override
            public void onNothingSelected(AdapterView<?> parent) {
                // Ничего не делаем: поля остаются как есть.
            }
        });
    }

    private void fillFields(String a, String b, String x) {
        updatingFields = true;
        etA.setText(a);
        etB.setText(b);
        etX.setText(x);
        updatingFields = false;
        hideError();
        clearFieldErrors();
        resetResultDisplay();
        updatePreview();
    }

    private void setupListeners() {
        findViewById(R.id.btnCalculate).setOnClickListener(v -> calculate());
        findViewById(R.id.btnClear).setOnClickListener(v -> clearFields(true));
        findViewById(R.id.btnOpenGraph).setOnClickListener(v -> openGraphFromFields());
        findViewById(R.id.btnAbout).setOnClickListener(v ->
                startActivity(new Intent(MainActivity.this, AboutActivity.class)));

        cbShowGraph.setOnCheckedChangeListener((buttonView, isChecked) -> {
            cardGraph.setVisibility(isChecked ? View.VISIBLE : View.GONE);
            if (isChecked) {
                cardGraph.setAlpha(0f);
                cardGraph.animate().alpha(1f).setDuration(220).start();
                updatePreview();
            }
        });

        TextWatcher watcher = new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
                // Не требуется.
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
                // Не требуется.
            }

            @Override
            public void afterTextChanged(Editable s) {
                if (updatingFields) {
                    return;
                }
                hideError();
                clearFieldErrors();
                resetResultDisplay();
                updatePreview();
            }
        };
        etA.addTextChangedListener(watcher);
        etB.addTextChangedListener(watcher);
        etX.addTextChangedListener(watcher);

        rgPrecision.setOnCheckedChangeListener((group, checkedId) -> {
            if (lastResult != null) {
                displayResult(true);
            }
        });
    }

    private void setupGestures() {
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
                if (Math.abs(dx) > Math.abs(dy)) {
                    if (Math.abs(dx) > SWIPE_THRESHOLD && Math.abs(velocityX) > SWIPE_VELOCITY) {
                        if (dx < 0) {
                            startActivity(new Intent(MainActivity.this, AboutActivity.class));
                        } else {
                            openGraphFromFields();
                        }
                        return true;
                    }
                } else if (dy > SWIPE_THRESHOLD && Math.abs(velocityY) > SWIPE_DOWN_VELOCITY) {
                    clearFields(true);
                    return true;
                }
                return false;
            }
        });
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        if (gestureDetector != null) {
            gestureDetector.onTouchEvent(ev);
        }
        return super.dispatchTouchEvent(ev);
    }

    private void calculate() {
        double[] values = readInputs();
        if (values == null) {
            return;
        }
        double a = values[0];
        double b = values[1];
        double x = values[2];
        FunctionCalculator.Result result = FunctionCalculator.calculate(a, b, x);
        if (!Double.isFinite(result.xSquared) || !Double.isFinite(result.y)) {
            showError("Слишком большие числа: результат выходит за допустимый диапазон.");
            return;
        }
        lastA = a;
        lastB = b;
        lastX = x;
        lastResult = result;
        displayResult(true);
        parabolaPreview.setFunction(a, b, x, result.y);
        hideKeyboard();
    }

    private void displayResult(boolean animate) {
        if (lastResult == null) {
            return;
        }
        int precision = getPrecision();
        String aText = FunctionCalculator.formatPlain(lastA);
        String bText = FunctionCalculator.formatPlain(lastB);
        String xText = FunctionCalculator.formatPlain(lastX);
        String yText = FunctionCalculator.format(lastResult.y, precision);
        String signB = lastB < 0 ? " − " + FunctionCalculator.formatPlain(Math.abs(lastB))
                : " + " + bText;
        String formula = "y = " + aText + "·(" + xText + ")²" + signB + "·(" + xText + ") = " + yText;
        String steps = "x² = " + FunctionCalculator.format(lastResult.xSquared, precision) + "\n"
                + "a·x² = " + aText + " · " + FunctionCalculator.format(lastResult.xSquared, precision)
                + " = " + FunctionCalculator.format(lastResult.aX2, precision) + "\n"
                + "b·x = " + bText + " · " + xText + " = "
                + FunctionCalculator.format(lastResult.bX, precision) + "\n"
                + "y = " + FunctionCalculator.format(lastResult.aX2, precision)
                + " + (" + FunctionCalculator.format(lastResult.bX, precision) + ") = " + yText;

        tvResultValue.setText("y = " + yText);
        tvResultFormula.setText(formula);
        tvResultSteps.setText(steps);
        tvResultSteps.setVisibility(View.VISIBLE);

        if (animate) {
            resultBox.animate().cancel();
            resultBox.setAlpha(0f);
            resultBox.setTranslationY(getResources().getDisplayMetrics().density * 18f);
            resultBox.animate()
                    .alpha(1f)
                    .translationY(0f)
                    .setDuration(350)
                    .setInterpolator(new DecelerateInterpolator())
                    .start();
        }
    }

    private int getPrecision() {
        int checked = rgPrecision.getCheckedRadioButtonId();
        if (checked == R.id.rbPrecision4) {
            return 4;
        }
        if (checked == R.id.rbPrecisionExact) {
            return -1;
        }
        return 2;
    }

    private double[] readInputs() {
        clearFieldErrors();
        hideError();
        Double a = parseField(etA, "a");
        if (a == null) {
            return null;
        }
        Double b = parseField(etB, "b");
        if (b == null) {
            return null;
        }
        Double x = parseField(etX, "x");
        if (x == null) {
            return null;
        }
        if (cbPositive.isChecked()) {
            if (a <= 0) {
                return rejectNonPositive(etA, "a");
            }
            if (b <= 0) {
                return rejectNonPositive(etB, "b");
            }
            if (x <= 0) {
                return rejectNonPositive(etX, "x");
            }
        }
        return new double[]{a, b, x};
    }

    private double[] rejectNonPositive(EditText field, String name) {
        field.setError("Должно быть > 0");
        field.requestFocus();
        showError("Включён режим «Только положительные значения»: a, b и x должны быть больше 0. Проверьте поле "
                + name + ".");
        return null;
    }

    private Double parseField(EditText field, String name) {
        String raw = field.getText() == null ? "" : field.getText().toString().trim();
        if (raw.isEmpty()) {
            field.setError("Заполните поле");
            field.requestFocus();
            showError("Заполните все поля: a, b и x.");
            return null;
        }
        String normalized = raw.replace(',', '.')
                .replace('−', '-')
                .replace('–', '-');
        double value;
        try {
            value = Double.parseDouble(normalized);
        } catch (NumberFormatException ex) {
            field.setError("Некорректное число");
            field.requestFocus();
            showError("Поле «" + name + "»: введите корректное число, например 1,5 или -2.");
            return null;
        }
        if (!Double.isFinite(value)) {
            field.setError("Недопустимое число");
            field.requestFocus();
            showError("Поле «" + name + "»: число слишком большое.");
            return null;
        }
        return value;
    }

    private void clearFieldErrors() {
        etA.setError(null);
        etB.setError(null);
        etX.setError(null);
    }

    private void showError(String message) {
        tvError.setText(message);
        tvError.setVisibility(View.VISIBLE);
    }

    private void hideError() {
        tvError.setVisibility(View.GONE);
    }

    private void resetResultDisplay() {
        lastResult = null;
        tvResultValue.setText("—");
        tvResultFormula.setText("Введите значения и нажмите «Вычислить».");
        tvResultSteps.setText("");
        tvResultSteps.setVisibility(View.GONE);
    }

    private void updatePreview() {
        Double a = tryParse(etA);
        Double b = tryParse(etB);
        if (a == null || b == null) {
            parabolaPreview.clearGraph();
        } else {
            parabolaPreview.setFunction(a, b, Double.NaN, Double.NaN);
        }
    }

    private Double tryParse(EditText field) {
        String raw = field.getText() == null ? "" : field.getText().toString().trim();
        if (raw.isEmpty()) {
            return null;
        }
        try {
            double value = Double.parseDouble(raw.replace(',', '.')
                    .replace('−', '-')
                    .replace('–', '-'));
            return Double.isFinite(value) ? value : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private void clearFields(boolean notify) {
        updatingFields = true;
        etA.setText("");
        etB.setText("");
        etX.setText("");
        spinnerExamples.setSelection(4);
        updatingFields = false;
        cbPositive.setChecked(false);
        hideError();
        clearFieldErrors();
        resetResultDisplay();
        parabolaPreview.clearGraph();
        hideKeyboard();
        if (notify) {
            Toast.makeText(this, "Поля очищены", Toast.LENGTH_SHORT).show();
        }
    }

    private void openGraphFromFields() {
        double[] values = readInputs();
        if (values == null) {
            return;
        }
        double a = values[0];
        double b = values[1];
        double x = values[2];
        FunctionCalculator.Result result = FunctionCalculator.calculate(a, b, x);
        if (!Double.isFinite(result.xSquared) || !Double.isFinite(result.y)) {
            showError("Слишком большие числа: результат выходит за допустимый диапазон.");
            return;
        }
        Intent intent = new Intent(this, GraphActivity.class);
        intent.putExtra(GraphActivity.EXTRA_A, a);
        intent.putExtra(GraphActivity.EXTRA_B, b);
        intent.putExtra(GraphActivity.EXTRA_X, x);
        intent.putExtra(GraphActivity.EXTRA_Y, result.y);
        startActivity(intent);
        hideKeyboard();
    }

    private void hideKeyboard() {
        View focused = getCurrentFocus();
        if (focused != null) {
            InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.hideSoftInputFromWindow(focused.getWindowToken(), 0);
            }
        }
    }
}
