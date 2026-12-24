package com.staniskhan.functionapp;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class FunctionCalculatorTest {

    @Test
    public void positiveValues() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(1, 2, 3);
        assertEquals(9.0, r.xSquared, 1e-9);
        assertEquals(9.0, r.aX2, 1e-9);
        assertEquals(6.0, r.bX, 1e-9);
        assertEquals(15.0, r.y, 1e-9);
    }

    @Test
    public void negativeCoefficientAndPositiveX() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(-2, 5, 4);
        assertEquals(-32.0, r.aX2, 1e-9);
        assertEquals(20.0, r.bX, 1e-9);
        assertEquals(-12.0, r.y, 1e-9);
    }

    @Test
    public void fractionalCoefficient() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(0.5, -3, 2);
        assertEquals(2.0, r.aX2, 1e-9);
        assertEquals(-6.0, r.bX, 1e-9);
        assertEquals(-4.0, r.y, 1e-9);
    }

    @Test
    public void negativeXAndZeroB() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(1, 0, -3);
        assertEquals(9.0, r.xSquared, 1e-9);
        assertEquals(9.0, r.aX2, 1e-9);
        assertEquals(0.0, r.bX, 1e-9);
        assertEquals(9.0, r.y, 1e-9);
    }

    @Test
    public void zeroA() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(0, 3, 2);
        assertEquals(0.0, r.aX2, 1e-9);
        assertEquals(6.0, r.bX, 1e-9);
        assertEquals(6.0, r.y, 1e-9);
    }

    @Test
    public void zeroValuesAreAllowed() {
        FunctionCalculator.Result r = FunctionCalculator.calculate(0, 0, 0);
        assertEquals(0.0, r.y, 1e-9);
    }

    @Test
    public void formatWithTwoDigits() {
        assertEquals("15,00", FunctionCalculator.format(15, 2));
        assertEquals("-12,50", FunctionCalculator.format(-12.5, 2));
        assertEquals("0,00", FunctionCalculator.format(-0.001, 2));
    }

    @Test
    public void formatWithFourDigits() {
        assertEquals("4,2500", FunctionCalculator.format(4.25, 4));
    }

    @Test
    public void formatExact() {
        assertEquals("0,5", FunctionCalculator.format(0.5, -1));
        assertEquals("15", FunctionCalculator.format(15, -1));
        assertEquals("-4", FunctionCalculator.format(-4.0, -1));
    }

    @Test
    public void formulaUsesMinusForNegativeB() {
        assertEquals("y = 0,5·x² − 3·x", FunctionCalculator.formula(0.5, -3));
        assertEquals("y = 1·x² + 2·x", FunctionCalculator.formula(1, 2));
    }
}
