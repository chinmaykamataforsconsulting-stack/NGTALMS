import { describe, it, expect } from 'vitest';

describe('Commerce & Coupon Engine Logic', () => {
  it('should calculate 50% discount correctly', () => {
    const subtotal = 4999.0;
    const discountPercentage = 50.0;
    const discountAmount = (subtotal * discountPercentage) / 100;
    const finalAmount = Math.max(0, subtotal - discountAmount);

    expect(discountAmount).toBe(2499.5);
    expect(finalAmount).toBe(2499.5);
  });

  it('should respect discount cap if defined', () => {
    const subtotal = 10000.0;
    const discountPercentage = 50.0;
    const maxDiscountCap = 3000.0;

    let discountAmount = (subtotal * discountPercentage) / 100;
    if (discountAmount > maxDiscountCap) {
      discountAmount = maxDiscountCap;
    }

    expect(discountAmount).toBe(3000.0);
    expect(subtotal - discountAmount).toBe(7000.0);
  });
});
