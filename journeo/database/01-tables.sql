create table users(
user_id int auto_increment primary key,
email varchar(255) unique not null,
username varchar(255) unique not null,
password varchar(255) not null,
refresh_token text,
created_at timestamp default current_timestamp,
updated_at timestamp default current_timestamp on update current_timestamp
);

create table trips(
trip_id int auto_increment primary key,
user_id int not null,
title varchar(255) not null,
description text,
destination varchar(255),
start_date date,
end_date date,
total_days int,
budget_estimate decimal(10,2),
is_public boolean,
cover_image_url varchar(255),
created_at timestamp default current_timestamp,
updated_at timestamp default current_timestamp on update current_timestamp,
foreign key (user_id) references users(user_id) on delete cascade
);

create table comment(
comment_id int auto_increment primary key,
user_id int not null,
trip_id int not null,
comment_text text,
created_at timestamp default current_timestamp,
updated_at timestamp default current_timestamp on update current_timestamp,
foreign key (user_id) references users(user_id) on delete cascade,
foreign key(trip_id) references trips(trip_id) on delete cascade
);

create table favourite(
favourite_id int auto_increment primary key,
user_id int not null,
trip_id int not null,
created_at timestamp default current_timestamp,
foreign key (user_id) references users(user_id) on delete cascade,
foreign key(trip_id) references trips(trip_id) on delete cascade,
CONSTRAINT unique_user_trip UNIQUE (user_id, trip_id)
);

create table itineraries(
itinerary_id int auto_increment primary key,
trip_id int not null,
day_number int not null,
date date,
created_at timestamp default current_timestamp,
foreign key(trip_id) references trips(trip_id) on delete cascade
);

create table activity(
activity_id int auto_increment primary key,
itinerary_id int not null,
activity_name varchar(255),
description text,
latitude decimal(10,8),
longitude decimal(11,8),
estimated_cost decimal(10,2),
cover_img varchar(255),
minimumDuration varchar(255),
created_at timestamp default current_timestamp,
foreign key (itinerary_id) references itineraries(itinerary_id) on delete cascade
);

CREATE VIEW user_id_to_username AS SELECT user_id, username FROM users;
