# Authentication Tests

## Password Requirements

| Requirement                    | Example     |
| ------------------------------ | ----------- |
| Minimum 8 characters           | `Abc12345!` |
| At least one uppercase letter  | `A`         |
| At least one lowercase letter  | `b`         |
| At least one number            | `1`         |
| At least one special character | `!@$%*?&`   |

## Prerequisites

1. Start the server:
   ```bash
   cd apps/api
   pnpm run start:dev
   ```

Server runs at: http://localhost:3000

---

## Test 1: Registration - Success

**Request:**

````bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@test.com","password":"Abc12345!","name":"New User"}'

  Expected Response:

  {
  "id": "...",
  "email": "newuser@test.com",
  "name": "New User",
  "createdAt": "..."
}

---

## Test 2: Registration - Duplicate Email

**Request:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@test.com","password":"Abc12345!","name":"New User"}'

 Expected Response:

  {
  "statusCode": 409,
  "message": "User already exists",
  "error": "Conflict"
}

---

## Test 4: Registration - Weak Password (Too Short)

**Request:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Abc1!","name":"Test"}'

 Expected Response:

  {
  "statusCode": 400,
  "message": "Password must be at least 8 characters long",
  "error": "Bad Request"
}

---

## Test 6: Registration - Weak Password (No Special Character)

**Request:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Abc12345","name":"Test"}'


  Expected Response:

  {
  "statusCode": 400,
  "message": "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)",
  "error": "Bad Request"
}
````

---

## Test 7: Login - Success

**Request:**

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@test.com","password":"Abc12345!"}'

  Expected Response:

  {
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "email": "newuser@test.com",
    "name": "New User",
    "createdAt": "..."
  }
}


---

## Summary

| Test | Endpoint | Expected Status |
|------|----------|-----------------|
| Registration Success | POST /auth/register | 201 Created |
| Duplicate Email | POST /auth/register | 409 Conflict |
| Invalid Email | POST /auth/register | 400 Bad Request |
| Weak Password (short) | POST /auth/register | 400 Bad Request |
| Weak Password (no uppercase) | POST /auth/register | 400 Bad Request |
| Weak Password (no special) | POST /auth/register | 400 Bad Request |
| Login Success | POST /auth/login | 200 OK |
| Invalid Credentials | POST /auth/login | 401 Unauthorized |
```
