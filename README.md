# MaziwaHub

## Local setup

1. Configure the database values in your private `.env` file.
2. Set `JWT_SECRET` to a unique random value of at least 32 bytes.
3. Apply the users table definition in [`sql/users.sql`](./sql/users.sql) after creating the `farmers` table.
4. Start the server with `npm start`; the farmer portal is served at `http://localhost:3000/`.
5. Run the tests with `npm test`.

Farmers register at `POST /api/register` using a phone number already in the `farmers` table. Login is at `POST /api/login`. Passwords are stored as bcrypt hashes; the API does not accept a role during public registration. Provision clerk and manager accounts through a trusted administrative process.

## Role permissions

| Action | Farmer | Clerk | Manager |
|---|---|---|---|
| View own payments and deliveries | Yes | Yes | Yes |
| View another farmer's payments or deliveries | No | Yes | Yes |
| Add a farmer or record a delivery | No | Yes | Yes |
| Correct or delete a delivery | No | Yes | Yes |
| Approve a monthly payout | No | No | Yes |

Authorization is enforced by the API, not only by the portal's role-specific controls. The Postman collection at [`postman/MaziwaHub-Farmer-Authorization.postman_collection.json`](./postman/MaziwaHub-Farmer-Authorization.postman_collection.json) checks that F012 cannot view F047's payment summary. Set the collection's F012 phone/password variables before running it.
