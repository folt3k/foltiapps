alter table app_user rename to users;
alter table users rename constraint app_user_pkey to users_pkey;
alter table users rename constraint app_user_email_key to users_email_key;
alter table users rename constraint app_user_family_id_fkey to users_family_id_fkey;
alter index idx_app_user_family_id rename to idx_users_family_id;
