# Feyiase English Assembly website

A responsive MERN website shaped around the church's royal blue, red and yellow identity. It runs even before MongoDB or Paystack are configured, while keeping content and payment integrations ready for production credentials.

## Quick start

1. Run `npm run install:all`
2. Configure the existing private `server/.env` file with the required service credentials
3. Run `npm run dev`
4. Open `http://localhost:5173`

The API runs at `http://localhost:5000`. Without MongoDB, public content uses safe fallback values and clearly marks unconfirmed schedules and locations.

## Official logo

The supplied brief references `logo(1).svg`, but that asset was not present. When available, place it at:

`client/public/assets/branding/church-logo.svg`

Then update `client/src/components/ChurchLogo.jsx` to render that image. The current letter mark is intentionally temporary and does not claim to be the official logo.

## Production

- Set `MONGODB_URI`, `CLIENT_URL` and `PAYSTACK_SECRET_KEY` in `server/.env`.
- Run `npm run build`, then `npm start`.
- Replace all `TBC` content through MongoDB after the church confirms its schedule, location, leadership details and official links.

## Administrator setup

1. Register the intended administrator through the normal member registration page.
2. Promote that registered account from the project root:
   `npm run make-admin --prefix server -- member@example.com`
3. Sign out and sign in again, then open `/admin`.

The admin portal can update the next worship service, publish notifications to all members, receive member messages and prayer requests, and publish or remove sermons.

For Cloudinary sermon storage, add these values to `server/.env`:

`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

Cloudinary credentials stay on the server and are never sent to the React client.

## SMS and email notifications

Admin announcements, news and events can be delivered to active members using their registered contact details. Add these values to `server/.env`:

`RESEND_API_KEY` and `EMAIL_FROM` for email delivery.

`ARKESEL_API_KEY`, `SMS_SENDER_ID` and `ARKESEL_SANDBOX=true` for Ghana SMS testing. Set `ARKESEL_SANDBOX=false` only when the sender ID is approved and the account is ready for live delivery.
