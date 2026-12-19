# NextGen Testing Academy (NGTA) LMS - Go-Live Production Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 25 — Full End-to-End Production Validation & Go-Live Certification  
**Date:** August 31, 2026  

---

## 1. 18-Step Manual Validation Procedure

1. **Homepage:** Verify Hero section, courses carousel, testimonials, and SEO metadata render correctly.
2. **Registration:** Create new account; verify bcrypt password hashing and welcome email trigger.
3. **Login:** Authenticate with valid credentials; verify session cookie `ngta_session` set with `HttpOnly` and `SameSite=Lax`.
4. **Course Discovery:** Browse `/courses`, apply category and search filters.
5. **Checkout:** Select course, apply valid coupon, verify server-calculated total price.
6. **Razorpay Payment:** Open Razorpay modal, complete test payment; verify signature verification passes.
7. **Enrollment Activation:** Confirm redirection to `/checkout/success` and active enrollment badge on `/app/dashboard`.
8. **Course Player:** Access `/app/learning/[slug]`, watch video lesson, verify next lesson unlocking.
9. **Quiz Assessment:** Submit quiz answers; verify score calculated server-side.
10. **Certificate Generation:** Pass final quiz; verify certificate issuance with unique QR code.
11. **Public Certificate Verification:** Open `/verify-certificate/[id]` in incognito window; verify valid badge.
12. **Email Delivery:** Verify receipt of enrollment confirmation and certificate delivery emails.
13. **WhatsApp Notification:** Verify instant WhatsApp alert on mobile device.
14. **Live Workshop Registration:** Register for upcoming live training session; verify capacity increment.
15. **Zoom Classroom Access:** Join session; verify private meeting URL accessed securely.
16. **Community Collaboration:** Post question in `/app/community`; reply from instructor account.
17. **Admin Governance:** Log in as Admin; view platform KPIs, user management, and audit log streams.
18. **Instructor Authoring:** Log in as Instructor; create draft module in `/instructor/courses`.
