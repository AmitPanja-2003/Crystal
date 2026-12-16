create table if not exists public.employee_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null,
  review_month date not null check (extract(day from review_month) = 1),
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 1000),
  manager_name text not null,
  created_at timestamptz not null default now(),
  unique (employee_id, review_month)
);

alter table public.employee_reviews enable row level security;
grant select, insert, update on public.employee_reviews to anon, authenticated;

drop policy if exists "Prototype can read reviews" on public.employee_reviews;
create policy "Prototype can read reviews" on public.employee_reviews
  for select to anon, authenticated using (true);

drop policy if exists "Prototype can add reviews" on public.employee_reviews;
create policy "Prototype can add reviews" on public.employee_reviews
  for insert to anon, authenticated with check (true);

drop policy if exists "Prototype can update reviews" on public.employee_reviews;
create policy "Prototype can update reviews" on public.employee_reviews
  for update to anon, authenticated using (true) with check (true);
