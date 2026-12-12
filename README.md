# Nova Online 2026

The website of Nova Online, the student fest of the BBA DBE programme at IIM Bangalore. Students register, pick events, form teams and read notices. The organising team runs all of it from `/admin`.

Built with Next.js 14, Tailwind and Neon (Postgres, login and file storage).

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in from the Neon console.
3. On an empty database, create the tables once: `node --env-file=.env.local scripts/neon-setup.mjs`
4. `npm run dev`, then open http://localhost:3000

The login page has demo logins when running locally. They use sample data and never touch the database.

## Put it online

Deploy on Vercel with the variables from `.env.example`, then add the site's address to the trusted domains in Neon Auth, or login will be refused.

## Where things are

- `src/components/campus`: the landing page
- `src/lib/neon`: database, login and file storage
- `neon/schema.sql`: tables and who may see or change what
- `scripts/bake-campus-art.mjs`: draws the campus artwork

Built by Ishaan Jha and Madhwendra Shukla. The Samarkan font is by Titivillus Foundry, see `public/fonts/samarkan-readme.txt`.
