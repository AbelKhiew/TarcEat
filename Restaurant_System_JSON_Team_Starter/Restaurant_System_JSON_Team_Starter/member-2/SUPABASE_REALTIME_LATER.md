# Real-Time Order Alert Engine

The owner queue uses a same-origin event stream at /owner/orders/events. The route checks the signed-in owner's restaurant access and joins a private Supabase Realtime Broadcast topic on the server. A pending-order insert sends a signal with no customer details. The queue then loads its records through the existing authorised order action.

## Supabase and deployment

1. Apply supabase/migrations/202612100001_kitchen_order_alert.sql to the project's Supabase database. The migration expects public.orders with the existing status and camel-case "restaurantId" columns used by the storage adapter.
2. Configure the server's SUPABASE_URL and SUPABASE_SECRET_KEY. If the private channel rejects the join with the project's opaque API key alone, set SUPABASE_REALTIME_SERVICE_ROLE_KEY to the project's enabled service-role JWT as a server-only variable. Keep these credentials away from client code.
3. On a multi-worker deployment, set the same RESTAURANT_SESSION_SECRET for all workers if you need session cookies to survive a Supabase key rotation. The application derives a separate session-signing key from SUPABASE_SECRET_KEY when this optional setting is absent. After updating from the old process-local cookies, sign in again.
4. Open the selected restaurant's Kitchen Order Queue and wait for “Live order alerts connected.” In a second browser, place a new order for that restaurant. Check that the banner appears without a reload, and enable sound to test the Web Audio chime. Verify that a different restaurant's order produces no alert in this queue.

The four-second fallback keeps the queue usable when the stream is unavailable. While live, a periodic reconciliation refresh also catches missed signals during a reconnect. The browser reconnects when the server renews the stream.
