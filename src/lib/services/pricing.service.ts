import { prisma } from "@/lib/prisma";

export interface PricingCalculationResult {
  productTitle: string;
  originalPrice: number;
  discountPrice?: number;
  couponCode?: string;
  couponDiscount: number;
  taxAmount: number;
  finalPayableAmount: number;
  currency: string;
}

export class PricingService {
  /**
   * Authoritatively calculates payable amounts on the server.
   * Protects against client-side price tampering.
   */
  static async calculatePrice(params: {
    productType: "COURSE" | "MEMBERSHIP" | "WORKSHOP" | "CONSULTATION";
    productId: string;
    couponCode?: string;
  }): Promise<PricingCalculationResult> {
    const { productType, productId, couponCode } = params;

    let productTitle = "NextGen Testing Academy Track";
    let originalPrice = 4999.0;
    let basePrice = 4999.0;

    if (productType === "COURSE") {
      const course = await prisma.course.findUnique({
        where: { id: productId },
      });

      if (!course) {
        throw new Error("Course product not found.");
      }

      productTitle = course.title;
      originalPrice = course.price;
      basePrice = course.discountPrice || course.price;
    } else if (productType === "MEMBERSHIP") {
      const plan = await prisma.membershipPlan.findUnique({
        where: { id: productId },
      });

      if (!plan) {
        throw new Error("Membership plan not found.");
      }

      productTitle = `VIP Pro Membership - ${plan.name}`;
      originalPrice = plan.monthlyPrice;
      basePrice = plan.monthlyPrice;
    } else if (productType === "WORKSHOP") {
      productTitle = "Live SDET Automation Bootcamp Pass";
      originalPrice = 3499.0;
      basePrice = 3499.0;
    } else if (productType === "CONSULTATION") {
      productTitle = "1-on-1 SDET Career Consultation";
      originalPrice = 1999.0;
      basePrice = 1999.0;
    }

    let couponDiscount = 0;
    let appliedCouponCode: string | undefined = undefined;

    if (couponCode && couponCode.trim()) {
      const normalizedCode = couponCode.toUpperCase().trim();
      const coupon = await prisma.coupon.findUnique({
        where: { code: normalizedCode },
      });

      if (coupon && coupon.isActive) {
        const now = new Date();
        const isValidDate = now >= coupon.validFrom && now <= coupon.validUntil;
        const meetsMinOrder = basePrice >= coupon.minOrderAmount;

        if (isValidDate && meetsMinOrder) {
          if (coupon.discountType === "PERCENTAGE") {
            couponDiscount = (basePrice * coupon.discountValue) / 100;
            if (coupon.maxDiscountCap && couponDiscount > coupon.maxDiscountCap) {
              couponDiscount = coupon.maxDiscountCap;
            }
          } else {
            couponDiscount = coupon.discountValue;
          }
          appliedCouponCode = coupon.code;
        }
      }
    }

    const finalPayableAmount = Math.max(0, Math.round(basePrice - couponDiscount));

    return {
      productTitle,
      originalPrice,
      discountPrice: basePrice < originalPrice ? basePrice : undefined,
      couponCode: appliedCouponCode,
      couponDiscount: Math.round(couponDiscount),
      taxAmount: 0.0, // Included in display price
      finalPayableAmount,
      currency: "INR",
    };
  }
}
