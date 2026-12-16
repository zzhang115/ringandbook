# Website conversion measurement

Optional GA4 measurement follows the visitor’s analytics preference. With consent, a recognized public landing-page path is retained in the browser for up to 30 days. GA4 events receive that path in `landing_path`. Event payloads exclude names, email addresses, phone numbers, messages, and account identifiers.

| Event | Trigger |
| --- | --- |
| `start_setup_click` | A visitor chooses the setup CTA. |
| `watch_demo_click` and `video_start` | A visitor opens or plays the demonstration. |
| `pricing_estimate_calculated` | A visitor calculates an estimate. Input values stay in the browser. |
| `select_plan` and `begin_checkout` | A visitor chooses a plan or opens Stripe Checkout. |
| `generate_lead` | EmailJS confirms a contact form was sent. |
| `setup_submitted` | Supabase confirms that an authenticated person’s setup request was saved. |
| `service_activated_seen` | The authenticated workspace or homepage observes a server-confirmed service activation. This is counted once per activation in that browser while consent is retained. |

Use the event-scoped GA4 dimension `landing_path` to compare engagement and saved setup requests by landing page. Use `setup_submitted` as the primary website conversion. Browser activation observations depend on the account holder revisiting the site.

For paid conversions, use Stripe invoices with a positive amount paid. Join by Stripe customer and read `rab_landing_path` from the customer’s metadata. A new setup checkout also includes this path in its session metadata when available. The server accepts only public marketing routes, preserves the first customer attribution recorded, and lets checkout proceed if the optional write fails. Test-mode enrollment is excluded. A Checkout redirect or a saved payment method does not indicate a collected payment.
