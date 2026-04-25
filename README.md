# TalentPool — Multi-AZ HR Portal on AWS

A production-style HR portal deployed on AWS with **CloudFormation-provisioned VPC**, **RDS MySQL**, **S3-backed static assets**, and a **horizontally-scaled web tier** behind an Application Load Balancer and Auto Scaling Group.

> Built to prove end-to-end cloud skills: IaC, multi-AZ networking, VPC security, a real database tier, decoupled static assets, load balancing, and rolling deploys via ASG Instance Refresh.

**Live demo:** `http://talentpool.hopto.org`
## Quick Start

Two ways to run this project — pick what suits you:

- **Local demo** (10 min, ₹0 cost) — clone, run with PHP + MySQL on your laptop
- **Full AWS deployment** (~90 min, requires AWS account) — multi-AZ production setup

Full instructions: see [SETUP.md](SETUP.md)
---

## Architecture

![Architecture Diagram](docs/architecture.png)

### Mermaid view

```mermaid
flowchart TB
    User["Users<br/>(Browser / Mobile)"]
    DNS["No-IP DNS<br/>talentpool.hopto.org"]
    IGW["Internet Gateway"]
    ALB["Application Load Balancer<br/>HTTP:80 → Target Group Tar1"]
    S3["S3 Bucket<br/>talentpool-assets-satvik<br/>(public-read, 11 images)"]

    subgraph AWS["AWS Cloud — ap-south-1"]
        subgraph VPC["VPC 172.20.0.0/16"]
            IGW

            subgraph ASG["Auto Scaling Group · min=2 max=4"]
                direction LR
                AZ1["AZ-1a<br/>EC2 · Nginx + PHP 8.2"]
                AZ2["AZ-1b<br/>EC2 · Nginx + PHP 8.2"]
                AZ3["AZ-1c<br/>EC2 · scale-out slot"]
            end

            RDS[("RDS MySQL<br/>db1 · SG: DB-Sg1<br/>talentpool_db")]

            ALB --> AZ1
            ALB --> AZ2
            ALB --> AZ3
            AZ1 --> RDS
            AZ2 --> RDS
            AZ3 --> RDS
        end
    end

    User --> DNS --> IGW --> ALB
    User -.images load directly.-> S3

    CF["CloudFormation<br/>Infra as Code"] -.provisions.-> VPC

    classDef aws fill:#FF9900,stroke:#232F3E,color:#fff
    classDef db fill:#3B48CC,stroke:#232F3E,color:#fff
    classDef s3 fill:#7AA116,stroke:#232F3E,color:#fff
    classDef cf fill:#D63384,stroke:#232F3E,color:#fff
    class ALB,AZ1,AZ2,AZ3,IGW aws
    class RDS db
    class S3 s3
    class CF cf
```

---

## Tech stack

| Layer | Stack |
|---|---|
| **IaC** | CloudFormation (VPC, subnets, IGW, route tables, SG, EC2) |
| **Compute** | EC2 t3.small · Amazon Linux 2023 · Auto Scaling Group across 3 AZs |
| **Web tier** | Nginx + PHP 8.2 (php-fpm) + MariaDB client |
| **Data tier** | RDS MySQL (db.t3.micro) · single-AZ · private via SG chain |
| **Static assets** | S3 (public-read bucket policy) · served directly to browser |
| **Load balancing** | Application Load Balancer · Target Group health checks |
| **DNS** | No-IP dynamic DNS |
| **Frontend** | HTML5, CSS (dark-mode design system), Vanilla JS (AJAX) |
| **Backend** | PHP (PDO + prepared statements), 2 form handlers → 2 tables |

---

## Screenshots

### Live application

![Homepage](screenshots/01-homepage.png)
*Homepage — hero, team collage (S3 images), featured roles, testimonials*

![Apply Form](screenshots/02-apply-form.png)
*Candidate application form — writes directly to RDS `candidates` table via AJAX*

### Database — proof the data flow works

![MySQL Candidates Table](screenshots/03-mysql-candidates-table-data-inserted.png)
*`candidates` table showing real form submissions — frontend → PHP/PDO → RDS MySQL*

![MySQL Onboarding Table](screenshots/04-mysql-onboarding-table-data-inserted.png)
*`onboarding` table — new-joiner registration data written via second form handler*

### AWS infrastructure

![EC2 + RDS Overview](screenshots/05-aws-ec2-rds-infrastructure-overview.png)
*AWS Console — EC2 instances behind the ASG + RDS database running in the same VPC*

### Configuration

![Nginx Config](screenshots/06-nginx-config.png)
*`/etc/nginx/conf.d/talentpool.conf` — server block pointing to PHP-FPM for form handlers*

![No-IP Domain](screenshots/07-noip-domain.png)
*No-IP dynamic DNS — `talentpool.hopto.org` pointing at the EC2 / ALB*

---

## Database schema

Three tables in `talentpool_db`:

```sql
-- Candidate applications (from Apply Now form)
CREATE TABLE candidates (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    role_applied  VARCHAR(150) NOT NULL,
    department    VARCHAR(100) NOT NULL,
    experience    VARCHAR(50)  NOT NULL,
    work_mode     VARCHAR(20)  NOT NULL,
    message       TEXT,
    applied_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- New-joiner registration (from Onboarding form)
CREATE TABLE onboarding (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    employee_id   VARCHAR(50)  NOT NULL UNIQUE,
    department    VARCHAR(100) NOT NULL,
    joining_date  DATE         NOT NULL,
    manager       VARCHAR(255) NOT NULL,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seeded reference table (8 rows)
CREATE TABLE departments (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500)
);
```

---

## Project structure

```
aws-talentpool-hr-platform/
├── README.md
├── LICENSE
├── .gitignore
├── cloudformation/
│   └── template.yaml                  # VPC + networking + initial EC2
├── website/
│   ├── public/                        # Nginx web root
│   │   ├── index.html                 # Homepage + team collage
│   │   ├── jobs.html                  # 17 jobs with department filter
│   │   ├── departments.html           # 8 department cards
│   │   ├── apply.html                 # Candidate form
│   │   ├── onboarding.html            # 30-day timeline + form
│   │   ├── css/style.css
│   │   └── js/main.js                 # AJAX + scroll reveal
│   ├── includes/
│   │   ├── db.php                     # RDS connection (placeholders in repo)
│   │   ├── submit_application.php     # → candidates table
│   │   └── submit_onboarding.php      # → onboarding table
│   └── nginx/
│       └── talentpool.conf            # server block for domain
├── docs/
│   └── architecture.png
└── screenshots/
    └── 01-07 (application, database, infra, config)
```

---

## How it was built (9-step flow)

1. **CloudFormation** — deployed the VPC, 3 public subnets across 3 AZs, Internet Gateway, route tables, security group, and an EC2 instance (t3.small, Amazon Linux 2023) as one stack.
2. **SSH access** — enabled password auth on the EC2 for convenience alongside key-based login.
3. **RDS MySQL** — created a DB Subnet Group (`b13-project1`) spanning all 3 subnets, launched a single-AZ MySQL instance (`db1`), and hardened the RDS security group to only accept port 3306 from the EC2 security group.
4. **Web stack** — installed Nginx + PHP 8.2 (php-fpm) + the MariaDB client on the EC2.
5. **S3 for assets** — created bucket `talentpool-assets-satvik`, uploaded 11 images, and attached a public-read bucket policy so `<img src>` tags load them directly.
6. **Database schema** — created `talentpool_db` and 3 tables (`candidates`, `onboarding`, `departments`).
7. **Website deploy** — SCP'd the `public/` and `includes/` folders from my Mac into the Nginx web root, fixed ownership and permissions, pointed `includes/db.php` at the RDS endpoint.
8. **DNS + Nginx** — created `talentpool.hopto.org` on No-IP, dropped `talentpool.conf` into `/etc/nginx/conf.d/`, tested with `nginx -t`, restarted.
9. **Scalability** — baked a `WebApp` AMI, built a Target Group, an Application Load Balancer, a Launch Template, and finally an Auto Scaling Group with min=2, max=4, target-tracking on CPU at 50%.

---

## Real issues I debugged along the way

This is the part I'm most proud of. The happy path is easy; these are the bugs that actually taught me something.

### 1. Stale AMI served inconsistent UI through the ALB

**Symptom:** Updates worked on the single source EC2, but `http://talentpool.hopto.org` randomly showed old and new UI depending on which instance the ALB routed to.

**Root cause:** After making changes on VM1, I'd forgotten to bake a new AMI. The ASG was launching instances from an outdated Launch Template version — old CSS, no S3 image integration. Users got served different versions of the site depending on which target the ALB picked.

**Fix:**
1. Created a new AMI from the updated VM1
2. Updated the Launch Template to Version 2 pointing at the new AMI
3. Explicitly set Version 2 as **default**
4. Triggered an **Instance Refresh** on the ASG with rolling update strategy ("Launch before terminating") for zero downtime

This was the single biggest lesson: **in an ASG world, the golden image IS the source of truth — you don't patch instances, you replace them.**

### 2. S3 images 404'd across the site

**Root causes (layered):**
- Bucket policy wasn't public → browser got `AccessDenied`
- "Block public access" at the bucket level was overriding the policy
- Some filenames in HTML had typos vs. what was actually uploaded
- A leftover `onerror="this.style.display='none'"` was silently hiding broken images instead of surfacing the error

**Fix:** Disabled the two policy-level block-public-access toggles, attached a `s3:GetObject` Allow-* bucket policy, fixed filename mismatches, removed the `onerror` handlers.

### 3. Nginx `unexpected ;` syntax error

Misplaced semicolon in `talentpool.conf`. `nginx -t` pointed at the exact line. Now I always run `nginx -t` before `systemctl restart nginx` — if the test fails, don't restart.

### 4. "No database selected" in MySQL

Forgot `USE talentpool_db;` after connecting. Obvious in hindsight.

### 5. SCP failures during deploy

Wrong `.pem` path and wrong destination ownership. Fixed via correct path + `chown` on the target folder.

### 6. Chrome force-upgraded to HTTPS

WhatsApp-shared links opened as `https://` and failed — the ALB only listens on port 80. Standardized on plain HTTP for the portfolio demo; proper HTTPS via ACM + ALB listener on 443 is on the roadmap.

---

## What to do next (roadmap)

- [ ] **HTTPS** — AWS Certificate Manager + ALB listener on 443, redirect 80 → 443
- [ ] **Private subnets for EC2** — move app tier off public subnets; only ALB stays public; add NAT gateway
- [ ] **Multi-AZ RDS** — flip the DB to Multi-AZ for HA
- [ ] **Secrets Manager** — pull DB creds from Secrets Manager via IAM instance profile instead of hardcoding
- [ ] **CloudWatch alarms + SNS** — CPU alarms, ALB 5xx alarms, email notifications
- [ ] **CI/CD** — GitHub Actions workflow that bakes a new AMI and triggers Instance Refresh on every push to `main`

---

## Credits

Built by **Satvik Bodke** · [LinkedIn](https://linkedin.com/in/satvik-bodke-b9a229194) · [GitHub](https://github.com/satvik55)

MIT licensed.
