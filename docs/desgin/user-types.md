# User Types & Roles

## Overview

Kiray has four user types with different permissions.

## User Types

### 1. Buyer (Default)

- **Access:** View properties, search, save favorites
- **Actions:** Contact agents, request viewings
- **Registration:** Anyone can register as buyer

### 2. Seller

- **Access:** All buyer permissions
- **Additional:** List properties for sale/rent, manage own listings
- **Becomes Seller:** First time they list a property

### 3. Agent

- **Access:** All seller permissions
- **Additional:** Professional profile, multiple listings, analytics
- **Verification:** Requires admin approval

### 4. Admin

- **Access:** All permissions
- **Additional:** Manage users, moderate listings, platform settings

## Permission Matrix

| Action              | Buyer | Seller | Agent | Admin |
| ------------------- | ----- | ------ | ----- | ----- |
| View properties     | ✅    | ✅     | ✅    | ✅    |
| Search properties   | ✅    | ✅     | ✅    | ✅    |
| Save favorites      | ✅    | ✅     | ✅    | ✅    |
| Contact agent       | ✅    | ✅     | ✅    | ✅    |
| List property       | ❌    | ✅     | ✅    | ✅    |
| Edit own listing    | ❌    | ✅     | ✅    | ✅    |
| Delete own listing  | ❌    | ✅     | ✅    | ✅    |
| Manage all listings | ❌    | ❌     | ❌    | ✅    |
| Manage users        | ❌    | ❌     | ❌    | ✅    |
| View analytics      | ❌    | ❌     | ❌    | ✅    |

## Future Enhancements

- Agent verification process
- Seller verification
- Agency accounts (multiple agents under one agency)
