package com.staniskhan.functionapp;

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.Locale;

/**
 * Вычисления по варианту 9: y = a * x^2 + b * x.
 * Класс не зависит от элементов интерфейса и проверяется модульными тестами.
 */
public final class FunctionCalculator {

    private FunctionCalculator() {
    }

    public static final class Result {
        public final double xSquared;
        public final double aX2;
        public final double bX;
        public final double y;

        public Result(double xSquared, double aX2, double bX, double y) {
            this.xSquared = xSquared;
            this.aX2 = aX2;
            this.bX = bX;
            this.y = y;
        }
    }

    public static Result calculate(double a, double b, double x) {
        double xSquared = x * x;
        double aX2 = a * xSquared;
        double bX = b * x;
        double y = aX2 + bX;
        return new Result(xSquared, aX2, bX, y);
    }

    /**
     * Форматирует число для вывода. precision < 0 — без округления
     * (до 12 значащих цифр), иначе — фиксированное число знаков после запятой.
     * В качестве десятичного разделителя используется запятая.
     */
    public static String format(double value, int precision) {
        if (!Double.isFinite(value)) {
            return "не определено";
        }
        if (precision < 0) {
            BigDecimal bd = BigDecimal.valueOf(value)
                    .round(new MathContext(12))
                    .stripTrailingZeros();
            String text = bd.toPlainString();
            if ("-0".equals(text)) {
                text = "0";
            }
            return text.replace('.', ',');
        }
        String text = String.format(Locale.US, "%." + precision + "f", value);
        if (text.startsWith("-") && new BigDecimal(text).compareTo(BigDecimal.ZERO) == 0) {
            text = text.substring(1);
        }
        return text.replace('.', ',');
    }

    /**
     * Компактная запись числа без лишних нулей (для коэффициентов и подстановки).
     */
    public static String formatPlain(double value) {
        return format(value, -1);
    }

    /**
     * Запись формулы с учётом знака коэффициента b: y = 1·x² − 3·x.
     */
    public static String formula(double a, double b) {
        String aText = formatPlain(a);
        String bAbs = formatPlain(Math.abs(b));
        String sign = b < 0 ? " − " : " + ";
        return "y = " + aText + "·x²" + sign + bAbs + "·x";
    }
}
