# SpringBoot-Access-Control

![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.6-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-JPA-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)

SpringBoot-Access-Control is an academic Role-Based Access Control (RBAC) and dynamic menu management iteration of the MicroTaskHub (`mth`) Spring Boot + React lineage. It introduces role/menu CRUD, role-to-menu mappings, basic task endpoints, and an admin-gated user directory endpoint (`role == 3`).

> **Relationship to other repos:** For the most feature-complete iteration in this lineage, see [MicroTaskHub-PostgreSQL](https://github.com/tarunkartikeya/MicroTaskHub-PostgreSQL).

---

## Key Features

- **User Auth & Admin User Listing (`UsersController`, `/authservice`):** `POST /signup`, `POST /signin`, `GET /uinfo` (reads `Token` header), `GET /users` (enforces `role == 3` admin check with safe field projection — unique among the six `mth` repos), and `GET /test`.
- **Roles & Dynamic Menu Management (`RolesController`):** `GET /roles`, `GET /menus`, `POST /roles`, `POST /menus`, `POST /role-mappings`, `DELETE /roles`, `DELETE /menus`.
- **Basic Task API (`TasksController`, `/taskservice`):** `POST /addtask`, `GET /listtask`.
- **React Admin UI (`frontend`):** Login/signup shell and role/menu management views in `Home.jsx`.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Java 25, Spring Boot 4.0.6 (`war`), Spring WebMVC, Spring Data JPA, PostgreSQL, `jjwt` 0.13.0, `springdoc-openapi` 3.0.2, Maven Wrapper |
| Frontend | React 19.2, React Router DOM 7.14, Vite 8.0, ESLint 9.39 |

*Unused declared dependency: `spring-boot-starter-mail`.*

---

## System Architecture

```mermaid
flowchart LR
    UI["React 19 RBAC Dashboard (:5173)"]
    API["Spring Boot 4.0.6 API (:8000)"]
    DB[("PostgreSQL (sec913mth)")]

    UI -->|REST + Token header| API
    API -->|Spring Data JPA| DB
```

---

## Project Structure

```text
SpringBoot-Access-Control/
├── backend/coreservices/
│   ├── src/main/java/mth/
│   │   ├── controller/        # UsersController, RolesController, TasksController
│   │   ├── models/            # Users, Roles, Menus, Rolesmapping, Task
│   │   ├── repository/        # UsersRepository, TaskRepository
│   │   ├── services/          # JwtService, UsersService, TaskService
│   │   ├── CoreservicesApplication.java
│   │   └── ServletInitializer.java
│   ├── src/main/resources/application.properties
│   ├── src/test/java/mth/CoreservicesApplicationTests.java
│   ├── Readme.txt             # Manual SQL seed instructions
│   ├── mvnw / mvnw.cmd
│   └── pom.xml
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/        # Home.jsx, ProgressBar.jsx
│   │   ├── App.jsx
│   │   ├── lib.js
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Prerequisites

- **JDK 25+**, **PostgreSQL** (`sec913mth` database), **Node.js 18+**, and `npm`

---

## Installation and Setup

```bash
git clone https://github.com/tarunkartikeya/SpringBoot-Access-Control.git
cd SpringBoot-Access-Control
```

1. Configure local PostgreSQL credentials in `backend/coreservices/src/main/resources/application.properties` and seed initial roles/menus using `backend/coreservices/Readme.txt`.
2. Start backend (`http://localhost:8000`):

```bash
cd backend/coreservices
.\mvnw.cmd spring-boot:run   # Windows (use ./mvnw on Linux/macOS)
```

3. Start frontend (`http://localhost:5173`):

```bash
cd frontend
npm install
npm run dev
```

*(Not executed during this audit; requires local PostgreSQL.)*

---

## Environment Variables

No environment variables are currently read; database settings are hardcoded in `application.properties`.

---

## Testing and Validation

- Only the default empty `CoreservicesApplicationTests.contextLoads()` test exists. No runtime or unit tests were executed during this audit.

---

## Known Security Issues and Limitations

1. **Client-controlled role on signup:** `UsersService.signup()` trusts the `role` sent by the frontend, allowing arbitrary admin self-registration.
2. **Unauthenticated RBAC & Task routes:** `RolesController` and `TasksController` enforce no authentication/authorization and use wildcard CORS (`*`).
3. **Hardcoded secrets & plaintext passwords:** Shared hardcoded JWT signing key (`JwtService.java`), hardcoded PostgreSQL credentials (`application.properties`), and plaintext password storage/checks (`UsersService.java`, `UsersRepository.java`).
4. **Stubbed UI & missing endpoints:** `My Task` and `Task Manager` tabs in `Home.jsx` render empty headings. Frontend calls three unimplemented backend routes: `POST /authservice/forgot-password`, `POST /authservice/signin-alternate`, and `POST /authservice/change-password`. Profile saves update `localStorage` only.
5. **Entity & hygiene issues:** `Rolesmapping` lacks `@IdClass`. `backend/coreservices/bin/` (18 files, 11 `.class`) is tracked in git.

---

## Future Improvements

- Add Spring Security, BCrypt password hashing, server-side role enforcement on all routes, and disallow client-specified roles on signup.
- Externalize DB credentials and JWT keys to environment variables.
- Complete task management UI views and implement/remove missing auth endpoints.
- Remove tracked `bin/` artifacts and add unit/integration tests.

---

## Contributors

- **Bhavana Tarun Bala Anjani Kartikeya** (`tarunkartikeya` / `klu-2500030890`) — sole contributor in git history (1 commit).

---

## License

No `LICENSE` file is currently present in this repository. All rights reserved by the author until a license is added.
