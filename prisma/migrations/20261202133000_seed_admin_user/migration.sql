INSERT INTO "User" ("id", "name", "email", "passwordHash", "role")
VALUES (
    'admin-initial',
    'Admin',
    'pravendrasankhala96@gmail.com',
    '$2b$12$xSQwhEZUxfErbNbchnbHReyOd7aQR8CGostlqQ7rvmCJFFwVp5WoW',
    'ADMIN'
)
ON CONFLICT ("email") DO UPDATE
SET
    "name" = EXCLUDED."name",
    "passwordHash" = EXCLUDED."passwordHash",
    "role" = EXCLUDED."role";
