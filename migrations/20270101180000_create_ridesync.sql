-- Fresh RideSync schema for AWS Amplify Gen 3. No seed users or data.


create table public.profiles (
  id text references auth."user"(id) on delete cascade primary key,
  full_name text not null,
  avatar_url text,
  gender text check (gender in ('male', 'female', 'other')),
  phone_number text,
  age integer check (age >= 18),
  bio text,
  vehicle_details jsonb, -- {type: string, model: string, color: string, number: string, year: number}
  license_number text,
  is_verified boolean default false,
  role text default 'passenger' check (role in ('passenger', 'driver', 'admin')),
  preferences jsonb default '{"chatty":"comfortable","music":"depending_on_mood","smoking":"no_smoking","pets":"depending_on_animal"}'::jsonb,
  vehicles jsonb default '[]'::jsonb,
  recent_searches jsonb default '[]'::jsonb,
  is_id_verified boolean default false,
  is_phone_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.rides (
  id uuid default gen_random_uuid() primary key,
  driver_id text references public.profiles(id) on delete cascade not null,
  source text not null,
  destination text not null,
  pickup_location text not null,
  drop_location text not null,
  departure_date date not null,
  departure_time time not null,
  total_seats integer not null check (total_seats > 0),
  available_seats integer not null check (available_seats >= 0),
  price_per_seat numeric(10,2) not null check (price_per_seat >= 0),
  vehicle_type text not null,
  vehicle_number text not null,
  description text,
  status text default 'scheduled' not null check (status in ('scheduled', 'active', 'completed', 'cancelled')),
  instant_booking boolean default false not null,
  pickup_address text,
  pickup_latitude double precision,
  pickup_longitude double precision,
  dropoff_address text,
  dropoff_latitude double precision,
  dropoff_longitude double precision,
  estimated_distance double precision,
  estimated_duration double precision,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.ride_bookings (
  id uuid default gen_random_uuid() primary key,
  ride_id uuid references public.rides(id) on delete cascade not null,
  passenger_id text references public.profiles(id) on delete cascade not null,
  driver_id text not null references public.profiles(id),
  seats_booked integer default 1 not null check (seats_booked > 0),
  note text,
  status text default 'pending' not null check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'active', 'completed')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(ride_id, passenger_id)
);

create table public.conversations (
  id uuid default gen_random_uuid() primary key,
  ride_id uuid references public.rides(id) on delete cascade not null,
  driver_id text references public.profiles(id) on delete cascade not null,
  passenger_id text references public.profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(ride_id, passenger_id)
);

create table public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id text references public.profiles(id) on delete cascade not null,
  message text not null,
  message_type text default 'text' check (message_type in ('text', 'coordination')) not null,
  read_status text default 'sent' check (read_status in ('sent', 'delivered', 'read')) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id text references public.profiles(id) on delete cascade not null,
  type text not null, -- booking_request, booking_accepted, booking_rejected, new_message, driver_arrived, ride_started, ride_completed
  title text not null,
  content text not null,
  link_id uuid, -- ride_id or booking_id
  is_read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.reviews (
  id uuid default gen_random_uuid() primary key,
  ride_id uuid references public.rides(id) on delete cascade not null,
  reviewer_id text references public.profiles(id) on delete cascade not null,
  reviewee_id text references public.profiles(id) on delete cascade not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  experience_rating integer check (experience_rating >= 1 and experience_rating <= 5),
  safety_rating integer check (safety_rating >= 1 and safety_rating <= 5),
  punctuality_rating integer check (punctuality_rating >= 1 and punctuality_rating <= 5),
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.live_locations (
  id uuid default gen_random_uuid() primary key,
  ride_id uuid references public.rides(id) on delete cascade not null,
  user_id text references public.profiles(id) on delete cascade not null,
  latitude double precision not null,
  longitude double precision not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (ride_id, user_id)
);

create table public.ride_tracking_sessions (
  ride_id uuid references public.rides(id) on delete cascade primary key,
  status text default 'inactive' not null check (status in ('inactive', 'pickup', 'active', 'completed')),
  driver_location_lat double precision,
  driver_location_lng double precision,
  passenger_location_lat double precision,
  passenger_location_lng double precision,
  driver_shared boolean default false not null,
  passenger_shared boolean default false not null,
  driver_arrived boolean default false not null,
  passenger_picked_up boolean default false not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.payments (
  id uuid default gen_random_uuid() primary key,
  booking_id uuid references public.ride_bookings(id) on delete cascade not null,
  amount numeric(10,2) not null check (amount >= 0),
  status text default 'paid' not null check (status in ('paid', 'pending', 'refunded')),
  payment_method text default 'card' not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.transfers (
  id uuid default gen_random_uuid() primary key,
  driver_id text references public.profiles(id) on delete cascade not null,
  amount numeric(10,2) not null check (amount >= 0),
  status text default 'completed' not null check (status in ('completed', 'pending', 'failed')),
  bank_name text not null,
  account_number text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Helpers live outside the API schema. Definer functions avoid recursive RLS
-- between rides, bookings and conversations. They use the request's auth.uid().
create schema if not exists private;
grant usage on schema public, private to anon, authenticated;

create function private.is_admin() returns boolean language sql stable security definer
set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create function private.is_driver(ride uuid) returns boolean language sql stable security definer
set search_path = '' as $$
  select exists(select 1 from public.rides where id = ride and driver_id = auth.uid());
$$;
create function private.is_participant(ride uuid) returns boolean language sql stable security definer
set search_path = '' as $$
  select private.is_driver(ride) or exists(select 1 from public.ride_bookings
    where ride_id = ride and passenger_id = auth.uid() and status in ('accepted','active','completed'));
$$;
create function private.in_conversation(conversation uuid) returns boolean language sql stable security definer
set search_path = '' as $$
  select exists(select 1 from public.conversations where id = conversation
    and auth.uid() in (driver_id, passenger_id));
$$;
create function private.can_notify(recipient text, link uuid) returns boolean language sql stable security definer
set search_path = '' as $$
  select recipient = auth.uid() or exists(select 1 from public.ride_bookings b
    where (b.ride_id = link or b.id = link)
    and ((b.passenger_id = auth.uid() and b.driver_id = recipient)
      or (b.driver_id = auth.uid() and b.passenger_id = recipient)))
    or exists(select 1 from public.conversations c where c.id = link
      and auth.uid() in (c.driver_id,c.passenger_id) and recipient in (c.driver_id,c.passenger_id));
$$;
revoke all on all functions in schema private from public;
grant execute on all functions in schema private to anon, authenticated;

-- Column-level permissions prevent clients from granting themselves admin or
-- verification privileges. Only an operator can create the first admin.
grant select on public.profiles to anon, authenticated;
grant insert (id,full_name,avatar_url) on public.profiles to authenticated;
grant update (full_name,avatar_url,gender,phone_number,age,bio,vehicle_details,
  license_number,preferences,vehicles,recent_searches) on public.profiles to authenticated;
alter table public.profiles enable row level security;
create policy profiles_read on public.profiles for select using (true);
create policy profiles_create on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_edit on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create function public.set_profile_verification(profile_id text, verified boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  update public.profiles set is_verified = verified where id = profile_id;
end;
$$;
revoke all on function public.set_profile_verification(text,boolean) from public;
grant execute on function public.set_profile_verification(text,boolean) to authenticated;

grant select on public.rides, public.reviews to anon, authenticated;
grant insert, update, delete on public.rides to authenticated;
alter table public.rides enable row level security;
create policy rides_read on public.rides for select using (true);
create policy rides_create on public.rides for insert to authenticated with check (driver_id = auth.uid());
create policy rides_edit on public.rides for update to authenticated using (driver_id = auth.uid()) with check (driver_id = auth.uid());
create policy rides_delete on public.rides for delete to authenticated using (driver_id = auth.uid());

grant select, insert on public.ride_bookings to authenticated;
grant update (status) on public.ride_bookings to authenticated;
alter table public.ride_bookings enable row level security;
create policy bookings_read on public.ride_bookings for select to authenticated
  using (passenger_id = auth.uid() or driver_id = auth.uid() or private.is_admin());
create policy bookings_create on public.ride_bookings for insert to authenticated
  with check (passenger_id = auth.uid() and passenger_id <> driver_id);
create policy bookings_edit on public.ride_bookings for update to authenticated
  using (passenger_id = auth.uid() or driver_id = auth.uid())
  with check (passenger_id = auth.uid() or driver_id = auth.uid());

-- One row lock serializes seat allocation for a ride. Accepted, active and
-- completed bookings all keep their allocation; cancellation returns seats.
create function private.allocate_booking() returns trigger language plpgsql security definer
set search_path = '' as $$
declare r public.rides; delta integer; previous_seats integer := 0;
begin
  select * into r from public.rides where id = new.ride_id for update;
  if not found then raise exception 'Ride not found'; end if;
  if tg_op = 'INSERT' then
    new.driver_id := r.driver_id;
    if r.status <> 'scheduled' then raise exception 'This ride is not accepting bookings'; end if;
    if new.status not in ('pending','accepted') or (new.status = 'accepted' and not r.instant_booking) then
      raise exception 'Driver approval required';
    end if;
  else
    if (new.id,new.ride_id,new.passenger_id,new.driver_id,new.seats_booked) is distinct from
       (old.id,old.ride_id,old.passenger_id,old.driver_id,old.seats_booked) then
      raise exception 'Booking details cannot be changed';
    end if;
    if new.status = old.status then return new; end if;
    if auth.uid() <> r.driver_id and new.status <> 'cancelled' then
      raise exception 'Only the driver can change booking status';
    end if;
    if not ((old.status = 'pending' and new.status in ('accepted','rejected','cancelled'))
      or (old.status = 'accepted' and new.status in ('active','completed','cancelled'))
      or (old.status = 'active' and new.status in ('completed','cancelled'))) then
      raise exception 'Invalid booking status change';
    end if;
    if old.status in ('accepted','active','completed') then previous_seats := old.seats_booked; end if;
  end if;
  delta := (case when new.status in ('accepted','active','completed') then new.seats_booked else 0 end) - previous_seats;
  if delta > 0 and (r.status <> 'scheduled' or r.available_seats < delta) then
    raise exception 'Not enough seats available';
  end if;
  if delta <> 0 then
    update public.rides set available_seats = available_seats - delta where id = new.ride_id;
  end if;
  return new;
end;
$$;
revoke all on function private.allocate_booking() from public;
create trigger allocate_booking before insert or update on public.ride_bookings
for each row execute function private.allocate_booking();

create function private.guard_ride() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.available_seats := new.total_seats;
  elsif pg_trigger_depth() = 1 then
    if new.driver_id <> old.driver_id or new.id <> old.id then raise exception 'Ride owner cannot change'; end if;
    if new.available_seats <> old.available_seats then raise exception 'Seats are managed by bookings'; end if;
    new.available_seats := old.available_seats + new.total_seats - old.total_seats;
  end if;
  if new.available_seats < 0 or new.available_seats > new.total_seats then raise exception 'Invalid seat count'; end if;
  return new;
end;
$$;
create trigger guard_ride before insert or update on public.rides for each row execute function private.guard_ride();

grant select, insert on public.conversations to authenticated;
alter table public.conversations enable row level security;
create policy conversations_read on public.conversations for select to authenticated using (auth.uid() in (driver_id,passenger_id));
create policy conversations_create on public.conversations for insert to authenticated with check (
  auth.uid() in (driver_id,passenger_id) and exists(select 1 from public.ride_bookings b
    where b.ride_id = conversations.ride_id and b.driver_id = conversations.driver_id
    and b.passenger_id = conversations.passenger_id and b.status in ('accepted','active','completed')));

grant select, insert on public.messages to authenticated;
grant update (read_status) on public.messages to authenticated;
alter table public.messages enable row level security;
create policy messages_read on public.messages for select to authenticated using (private.in_conversation(conversation_id));
create policy messages_create on public.messages for insert to authenticated with check (sender_id = auth.uid() and private.in_conversation(conversation_id));
create policy messages_read_receipt on public.messages for update to authenticated
  using (private.in_conversation(conversation_id)) with check (private.in_conversation(conversation_id));

grant select, insert on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;
alter table public.notifications enable row level security;
create policy notifications_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_create on public.notifications for insert to authenticated with check (private.can_notify(user_id,link_id));
create policy notifications_mark_read on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant insert on public.reviews to authenticated;
alter table public.reviews enable row level security;
create policy reviews_read on public.reviews for select using (true);
create policy reviews_create on public.reviews for insert to authenticated with check (
  reviewer_id = auth.uid() and reviewer_id <> reviewee_id and private.is_participant(ride_id)
  and exists(select 1 from public.rides where id = reviews.ride_id and status = 'completed')
  and (exists(select 1 from public.rides where id = reviews.ride_id and driver_id = reviews.reviewee_id)
    or exists(select 1 from public.ride_bookings where ride_id = reviews.ride_id and passenger_id = reviews.reviewee_id and status = 'completed')));
create unique index reviews_one_per_person on public.reviews(ride_id,reviewer_id,reviewee_id);

grant select, insert, update on public.live_locations to authenticated;
alter table public.live_locations enable row level security;
create policy locations_read on public.live_locations for select to authenticated using (private.is_participant(ride_id));
create policy locations_create on public.live_locations for insert to authenticated with check (user_id = auth.uid() and private.is_participant(ride_id));
create policy locations_update on public.live_locations for update to authenticated using (user_id = auth.uid() and private.is_participant(ride_id))
  with check (user_id = auth.uid() and private.is_participant(ride_id));

grant select, insert, update on public.ride_tracking_sessions to authenticated;
alter table public.ride_tracking_sessions enable row level security;
create policy tracking_read on public.ride_tracking_sessions for select to authenticated using (private.is_participant(ride_id));
create policy tracking_create on public.ride_tracking_sessions for insert to authenticated with check (private.is_driver(ride_id));
create policy tracking_update on public.ride_tracking_sessions for update to authenticated using (private.is_participant(ride_id)) with check (private.is_participant(ride_id));
create function private.guard_tracking() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.ride_id <> old.ride_id then raise exception 'Tracking ride cannot change'; end if;
  if tg_op = 'INSERT' and auth.uid() is not null then
    if new.status <> 'inactive' or new.driver_arrived or new.passenger_picked_up then raise exception 'Tracking must start inactive'; end if;
  elsif tg_op = 'UPDATE' and auth.uid() is not null and not private.is_driver(old.ride_id) then
    if (new.ride_id,new.status,new.driver_arrived,new.passenger_picked_up,new.driver_shared,new.driver_location_lat,new.driver_location_lng)
      is distinct from (old.ride_id,old.status,old.driver_arrived,old.passenger_picked_up,old.driver_shared,old.driver_location_lat,old.driver_location_lng) then
      raise exception 'Only the driver can control the ride';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger guard_tracking before insert or update on public.ride_tracking_sessions for each row execute function private.guard_tracking();

-- Financial rows are read-only for browser clients. Only trusted server-side
-- payment processing may record a payment or payout.
grant select on public.payments, public.transfers to authenticated;
alter table public.payments enable row level security;
alter table public.transfers enable row level security;
create policy payments_read on public.payments for select to authenticated using (
  exists(select 1 from public.ride_bookings b where b.id = payments.booking_id and auth.uid() in (b.driver_id,b.passenger_id)));
create policy transfers_read on public.transfers for select to authenticated using (driver_id = auth.uid());

create index rides_search_idx on public.rides(source,destination,departure_date);
create index bookings_ride_idx on public.ride_bookings(ride_id);
create index bookings_passenger_idx on public.ride_bookings(passenger_id);
create index bookings_driver_idx on public.ride_bookings(driver_id);
create index messages_conversation_idx on public.messages(conversation_id,created_at);
create index notifications_user_idx on public.notifications(user_id,created_at);
create index reviews_reviewee_idx on public.reviews(reviewee_id);
create index locations_ride_idx on public.live_locations(ride_id);

-- A ride's tracking, ride status and booking statuses change together.
create function public.set_tracking_status(ride uuid, new_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous_status text;
begin
  if not private.is_driver(ride) then raise exception 'Driver access required' using errcode = '42501'; end if;
  select status into previous_status from public.ride_tracking_sessions where ride_id = ride for update;
  if not found then raise exception 'Tracking session not found'; end if;
  if previous_status = new_status then return; end if;
  if not ((previous_status = 'inactive' and new_status in ('pickup','active'))
    or (previous_status = 'pickup' and new_status = 'active')
    or (previous_status = 'active' and new_status = 'completed')) then
    raise exception 'Invalid tracking status change';
  end if;
  update public.ride_tracking_sessions set status = new_status where ride_id = ride;
  if new_status = 'active' then
    update public.rides set status = 'active' where id = ride;
    update public.ride_bookings set status = 'active' where ride_id = ride and status = 'accepted';
  elsif new_status = 'completed' then
    update public.rides set status = 'completed' where id = ride;
    update public.ride_bookings set status = 'completed' where ride_id = ride and status in ('accepted','active');
  end if;
end;
$$;
revoke all on function public.set_tracking_status(uuid,text) from public;
grant execute on function public.set_tracking_status(uuid,text) to authenticated;

-- IAM-signed server calls use service_role, never browser publishable keys.
grant usage on schema public, private to service_role;
grant all on public.profiles, public.rides, public.ride_bookings, public.conversations,
  public.messages, public.notifications, public.reviews, public.live_locations,
  public.ride_tracking_sessions, public.payments, public.transfers to service_role;
