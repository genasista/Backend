# 🧭 Genassista Backend — Runbook & Demo Guide

This runbook provides complete instructions for setting up, running, seeding, and demonstrating the **Genassista Adaptive Unified API**.  
It covers everything from a fresh environment to a working local demo with seeded data — **end-to-end in under 10 minutes**.

---

## 📘 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Prerequisites](#prerequisites)
4. [Installation](#installation)
5. [Configuration](#configuration)
6. [Database & Seeding](#database--seeding)
7. [Running the Application](#running-the-application)
8. [API Documentation](#api-documentation)
9. [Demo Mode & Acceptance Flow](#demo-mode--acceptance-flow)
10. [Data Management](#data-management)
11. [Troubleshooting](#troubleshooting)
12. [Support](#support)

---

## 1. System Overview

The **Genassista Backend** provides a unified API layer that normalizes data from multiple LMS platforms (Google Classroom, Vklass, Unikum, etc.) into a **neutral JSON schema**.  
It includes sample academic data and a full demo flow for testing.

**Key Features**
- Unified API for Courses, Users, Assignments, Grades, and Submissions
- PostgreSQL database with Knex migrations
- Azure Blob or local artifact storage
- Demo routes with authentication, rate limiting, seeded data, and dashboard

---

## 2. Architecture

| Layer | Tech | Description |
|-------|------|--------------|
| API | Express + TypeScript | Core REST backend |
| Database | PostgreSQL | via Knex migrations |
| Storage | Azure Blob / Local FS | Submission artifacts |
| Contracts | OpenAPI + Zod | Unified LMS-neutral schema |
| Docs | Swagger UI | Mounted at `/api-docs` |
| Demo | Express Routes | `/api/demo/*` for sandbox showcase |

---

## 3. Prerequisites

- Node.js **v20+**
- **npm** (or Yarn)
- **Docker + Docker Compose** (for local PostgreSQL)
- Git
- PowerShell or Bash terminal

---

## 4. Installation

Clone and set up dependencies:

```bash
git clone https://genassista-ai@dev.azure.com/genassista-ai/Genassista/_git/backend
cd backend
npm ci
