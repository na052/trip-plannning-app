-- Create itineraries table
create table if not exists public.itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  start_date date not null,
  end_date date not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.itineraries enable row level security;

-- RLS policies for itineraries
create policy "Users can view their own itineraries"
  on public.itineraries for select
  using (auth.uid() = user_id);

create policy "Users can create their own itineraries"
  on public.itineraries for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own itineraries"
  on public.itineraries for update
  using (auth.uid() = user_id);

create policy "Users can delete their own itineraries"
  on public.itineraries for delete
  using (auth.uid() = user_id);

-- Create index for user queries
create index itineraries_user_id_idx on public.itineraries(user_id);
