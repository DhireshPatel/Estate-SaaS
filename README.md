# Estate SaaS: multi-dealer property websites and admin

Next.js (App Router, JavaScript), plain CSS, Supabase (PostgreSQL, Auth, Storage). Deploys to Vercel.

## 1. Architecture

    Visitor ──> /dealer/[slug]  (server rendered) ──> Supabase as "anon"
    Dealer  ──> /admin/*        (login required)  ──> Supabase as "authenticated"
                                                        │
                                          Row Level Security decides what each can see

- One dealer = one Supabase Auth user = one row in `profiles`. `dealer_id` is that user's id.
- Isolation is enforced **in the database**, not only in the UI. A dealer can read and change only their own rows and storage folder (`<dealer_id>/...`).
- Visitors can read only published, available listings of active dealers. Sold and rented listings disappear automatically.
- Visitors cannot write to tables. The enquiry form calls the `submit_enquiry` database function, which validates, blocks duplicates and rate limits.
- No service role key is used anywhere in the app.

### Folders

    app/          routes (public site, login, password reset, admin)
    components/   public, admin, forms, shared
    lib/          supabase clients, database queries, helpers
    styles/       plain CSS
    supabase/     schema.sql, policies.sql
    proxy.js      session refresh, /admin protection, optional subdomains
                  (Next.js 16 name for middleware)

## 2. Requirements

Node.js 20.9 or newer, a Supabase account, and (to deploy) GitHub and Vercel accounts.

## 3. Supabase setup

1. Create a project at supabase.com.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql` and Run.
3. New query: paste all of `supabase/policies.sql` and Run.
   Run each file once, on a new project.
4. **Storage**: check that the buckets `property-images` and `dealer-assets` exist and are marked Public. `policies.sql` creates them with a 5 MB limit, JPG/PNG/WebP only, and per-dealer upload and delete policies. If your project refuses the storage statements, create the two buckets by hand with those settings, then run the three `create policy ... on storage.objects` statements again.
5. **Authentication > Sign In / Providers**: keep Email enabled and turn **off** "Allow new users to sign up". You create dealers yourself.
6. **Authentication > URL Configuration**:
   - Site URL: `http://localhost:3000` (later, your live address)
   - Redirect URLs: add `http://localhost:3000/**` (later also `https://your-domain/**`)

## 4. Run locally

    npm install
    cp .env.example .env.local      # Windows: copy .env.example .env.local
    # edit .env.local with your Project URL and anon/publishable key
    npm run dev

Open http://localhost:3000.

## 5. Create the first dealer (repeat for every new dealer)

1. **Authentication > Users > Add user > Create new user**. Enter email and password and tick **Auto Confirm User**.
2. **SQL Editor**, run:

       select public.create_dealer('dealer@example.com', 'Shree Properties', 'shree-properties');

   The last value is the website address: `/dealer/shree-properties`. Use lowercase letters, numbers and hyphens.
3. The dealer signs in at `/login`, fills in **Profile** and **Settings**, then adds properties.

Platform owner tasks (SQL Editor):

    update public.profiles set is_active = false where slug = 'shree-properties';  -- suspend
    update public.profiles set is_active = true  where slug = 'shree-properties';  -- restore
    update public.profiles set slug = 'new-name' where slug = 'shree-properties';  -- change address

Deleting an Auth user deletes their database records, but not their photo files. Remove their folder in Storage too.

## 6. Password reset emails (set this up before real dealers use it)

Supabase's built-in email service is meant for testing: it only delivers to addresses in your own Supabase team and is heavily rate limited. For dealers, add your own SMTP provider under **Authentication > Emails > SMTP Settings**.

By default the reset link must be opened in the same browser that requested it. To make it work on any device, change the **Reset Password** email template link to:

    <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Reset password</a>

## 7. Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is ignored by git).
2. Vercel > **Add New > Project** > import the repository. The framework is detected as Next.js.
3. Add environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (your live URL, no trailing slash).
4. Deploy. Then update the Supabase Site URL and Redirect URLs (step 3.6).
5. If you change environment variables later, redeploy.

Vercel's free Hobby plan is for non-commercial use, so a paid SaaS needs a paid plan.

## 8. Subdomains and custom domains

- **Subdomains** (`shree-properties.example.com`): set `NEXT_PUBLIC_ROOT_DOMAIN=example.com`, add the wildcard domain `*.example.com` in Vercel, and redeploy. The subdomain's home page shows that dealer's site. Inner links keep the `/dealer/slug/...` form.
- **Custom domains**: the `profiles.custom_domain` column is reserved for this. Routing by custom domain is **not** built yet; it needs a lookup in `proxy.js` and each domain added in Vercel.

## 9. Test checklist after setup

1. Log in. 2. Add a property with several photos. 3. Save and publish. 4. Open the dealer website and check it. 5. Edit the price and check again. 6. Send an enquiry from the property page. 7. See it under Enquiries. 8. Mark the property sold and confirm it has left the website. 9. Log in as a second dealer and confirm none of it is visible. 10. Try "Forgot password".

## 10. Good to know

- Photos are resized in the browser to at most 2000 px before upload. Maximum 30 per property. iPhone HEIC files must be converted to JPG (the iPhone photo picker normally does this).
- The buckets are public so photos load quickly. A draft's photo is not listed anywhere, but someone who has its exact URL can open it.
- Spam protection is a hidden trap field plus database duplicate and rate limits. For a busy public launch, add a CAPTCHA (for example Cloudflare Turnstile) checked on the server.
- Testimonials, "Why choose us" and About text are entered by each dealer under Settings.
- Prices are shown in rupees. Ten-digit WhatsApp numbers are treated as Indian (+91).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Supabase is not configured yet" | Check `.env.local`, then restart `npm run dev` |
| "No dealer access" after login | Run `create_dealer` for that email, or re-activate the dealer |
| "permission denied for table" | Run `policies.sql` |
| Photo upload fails | Check both buckets exist and the storage policies ran |
| Dealer page shows 404 | Check the slug and that `is_active` is true |
