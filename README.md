# CampusSync – Campus Resource Booking System

CampusSync is a full-stack web application designed to simplify the process of booking and managing rooms and other resources within a university campus.

The system provides separate functionality for students and administrators, with secure authentication, room management, booking management, and notifications.

## Features

### Student
- Student registration and login
- Secure authentication using JWT
- View available campus rooms
- Book a room
- View personal bookings
- Filter and search bookings
- Cancel bookings
- View notifications
- Manage profile

### Admin
- Secure admin authentication
- Manage campus rooms
- Manage users
- View and manage bookings
- Approve or manage booking requests
- Manage notifications

## Tech Stack

### Frontend
- React
- Vite
- JavaScript
- HTML5
- CSS3

### Backend
- Java 21
- Spring Boot
- Spring Web
- Spring Security
- Spring Data JPA
- REST APIs

### Database
- PostgreSQL
- Hibernate / JPA
- Flyway

### Development Tools
- Maven
- Docker
- Git & GitHub

## Architecture

The backend follows a layered architecture:

```text
Frontend (React)
       |
       | REST API
       ↓
Spring Boot Controllers
       |
       ↓
Service Layer
       |
       ↓
Repository Layer
       |
       ↓
PostgreSQL Database