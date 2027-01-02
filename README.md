# SubDub: Subscription Tracker API

A REST API for keeping track of recurring subscriptions like Netflix, Spotify or a gym membership. You sign up, add your subscriptions, and the API emails you before each one renews, at 7, 5, 2 and 1 days out, so a charge never catches you off guard.

I built it with Node.js, Express and MongoDB and implemented: authentication, validation, error handling, rate limiting and background jobs that run days or weeks after the request that started them.

## Tech stack

| Area | Tools |
|---|---|
| Server | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens, bcrypt password hashing |
| Security | Arcjet (bot detection, rate limiting, attack protection) |
| Scheduled reminders | Upstash Workflow (QStash) |
| Email | Nodemailer over Gmail SMTP |
| Dates | Day.js |

## What it does

- Sign-up and sign-in, with passwords hashed using bcrypt and a signed JWT returned on success. Sign-up runs inside a MongoDB transaction, so a failure partway through doesn't leave half a user behind.
- Protected routes. A middleware checks the `Authorization: Bearer <token>` header, loads the user and attaches them to the request. Users can only read their own subscriptions.
- Subscriptions are validated by the schema: price range, currency, category, start date in the past, and a renewal date after the start date. If you leave out the renewal date, it's worked out from the start date and billing frequency. A subscription whose renewal date has passed is marked `expired`.
- Every request goes through Arcjet, which blocks automated traffic and limits each client to a burst of 10 requests, refilled at 5 every 10 seconds.
- Errors from every route are handled in one place. Mongoose errors (bad IDs, duplicate emails, failed validation) are turned into clear messages with the right status codes.

## How the reminders work

This was the most interesting part to build. When a subscription is created, the API starts a workflow on Upstash and returns straight away. The workflow then:

1. Loads the subscription and its owner's name and email.
2. Stops if the subscription isn't active or has already renewed.
3. For each reminder date, it sleeps until that day, then sends an HTML email with the plan, price, renewal date and payment method.

The sleeping doesn't tie up the server. Upstash ends the request, calls the endpoint back when the date arrives, and replays the function from the top. Steps that have already finished return their saved results instead of running again, so a reminder that was already sent isn't sent twice, even if the server restarts in between.

## API endpoints

All routes are prefixed with `/api/v1`.

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/sign-up` | No | Create an account and get a token |
| POST | `/auth/sign-in` | No | Sign in and get a token |
| GET | `/users` | No | List users |
| GET | `/users/:id` | Yes | Get one user, without the password |
| POST | `/subscriptions` | Yes | Add a subscription and schedule its reminders |
| GET | `/subscriptions/user/:id` | Yes | List your own subscriptions |
| POST | `/workflows/subscription/reminder` | Upstash | Runs the reminder workflow; called by Upstash, not by users |

Creating a subscription:

```http
POST /api/v1/subscriptions
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Netflix Premium",
  "price": 15.99,
  "currency": "USD",
  "frequency": "monthly",
  "category": "entertainment",
  "paymentMethod": "Credit Card",
  "startDate": "2026-12-20"
}
```

## Running it locally

You'll need Node.js 22.24 or newer, a MongoDB database (a free MongoDB Atlas cluster works), and accounts with Arcjet and Upstash.

```bash
git clone https://github.com/sareebali/subscription-tracker.git
cd subscription-tracker
npm install
```

Create a file called `.env.development.local` in the project root:

```env
PORT=5500
SERVER_URL=http://localhost:5500
NODE_ENV=development

DB_URI=your-mongodb-connection-string

JWT_SECRET=a-long-random-string
JWT_EXPIRES_IN=1d

ARCJET_KEY=your-arcjet-key
ARCJET_ENV=development

QSTASH_URL=your-qstash-url
QSTASH_TOKEN=your-qstash-token

EMAIL_PASSWORD=your-gmail-app-password
```

`EMAIL_PASSWORD` is a Gmail app password, not your normal Gmail password. The sending address is set in `config/nodemailer.js`.

Upstash has to be able to reach `SERVER_URL`, which it can't do for `localhost` from the cloud. For local testing, run the QStash development server with `npx @upstash/qstash-cli dev` and use the URL and token it prints.

Then start the server:

```bash
npm run dev    # restarts on file changes
npm start      # plain node
```

## Project structure

```
config/        environment variables, Arcjet, Upstash and Nodemailer setup
controllers/   route logic for auth, users, subscriptions and the reminder workflow
database/      MongoDB connection
middlewares/   JWT auth, Arcjet protection and error handling
models/        Mongoose schemas for users and subscriptions
routes/        Express routers
utils/         email sending and HTML templates
app.js         app setup and entry point
```

## What's next

Some routes are placeholders that return a fixed message for now. Next on the list:

- sign-out
- updating, cancelling and deleting subscriptions
- listing upcoming renewals
- updating and deleting a user's account
