import { prisma } from "@/lib/prisma";
import { PricingService } from "./pricing.service";

export interface CreateOrderParams {
  userId: string;
  productType: "COURSE" | "MEMBERSHIP" | "WORKSHOP" | "CONSULTATION";
  productId: string;
  couponCode?: string;
  affiliateId?: string;
  metadata?: Record<string, any>;
}

export class OrderService {
  /**
   * Authoritatively creates an order in INITIATED status.
   * CRITICAL: Creating an order does NOT create enrollment.
   */
  static async createOrder(params: CreateOrderParams) {
    const { userId, productType, productId, couponCode, affiliateId, metadata } = params;

    // 1. Authoritative Pricing Calculation
    const pricing = await PricingService.calculatePrice({
      productType,
      productId,
      couponCode,
    });

    const orderNumber = `NGTA-ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          productType,
          productId,
          productTitle: pricing.productTitle,
          subtotalAmount: pricing.originalPrice,
          discountAmount: pricing.couponDiscount,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.finalPayableAmount,
          currency: pricing.currency,
          status: "INITIATED", // Order initiated, awaiting payment verification
          couponCode: pricing.couponCode || null,
          affiliateId: affiliateId || null,
          metadata: metadata ? JSON.stringify(metadata) : null,
          items: {
            create: {
              title: pricing.productTitle,
              unitPrice: pricing.originalPrice,
              quantity: 1,
              totalPrice: pricing.finalPayableAmount,
            },
          },
        },
        include: {
          items: true,
          user: true,
        },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId: userId,
          action: "ORDER_CREATED",
          entityType: "Order",
          entityId: order.id,
          metadata: JSON.stringify({
            orderNumber: order.orderNumber,
            productTitle: pricing.productTitle,
            totalAmount: pricing.finalPayableAmount,
          }),
        },
      });

      return order;
    });
  }

  /**
   * Retrieves an order with object-level authorization (IDOR protection).
   */
  static async getOrderById(orderId: string, requestingUserId: string) {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: orderId }, { orderNumber: orderId }],
      },
      include: {
        items: true,
        transactions: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!order) {
      throw new Error("Order not found.");
    }

    // Verify requester ownership or administrative authority
    const requestingUser = await prisma.user.findUnique({
      where: { id: requestingUserId },
      select: { id: true, roles: true },
    });

    const isOwner = order.userId === requestingUserId;
    const isAdmin = requestingUser?.roles.includes("ADMIN") || requestingUser?.roles.includes("SUPER_ADMIN");

    if (!isOwner && !isAdmin) {
      throw new Error("Unauthorized: Access to this order is restricted.");
    }

    return order;
  }

  /**
   * Retrieves user order history.
   */
  static async getUserOrders(userId: string) {
    return await prisma.order.findMany({
      where: { userId },
      include: {
        items: true,
        transactions: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
