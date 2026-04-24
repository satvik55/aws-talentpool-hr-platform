# TalentPool — Modern HR Portal on AWS

A full-stack HR portal deployed on AWS using CloudFormation, EC2, RDS MySQL, S3, Application Load Balancer, and Auto Scaling.

## Quick Start

1. **Read** `TalentPool_AWS_Project.docx` — the step-by-step build guide (9 steps).
2. **Deploy** `cloudformation/template.yaml` in AWS Console → CloudFormation.
3. **SSH** into the EC2 instance and follow Steps 2–9 in the document.
4. **Upload images** to S3 (see Step 5 in the doc for the full image list).
5. **Copy** the `website/` folders to EC2 and configure Nginx (Step 7–8).
6. **Scale** using the AMI → Launch Template → ALB → ASG flow (Step 9).

## Project Structure

```
talentpool/
├── cloudformation/
│   └── template.yaml                    # VPC + EC2 infrastructure as code
├── docs/
│   └── TalentPool_AWS_Project.docx      # Full 9-step build guide
└── website/
    ├── public/                          # → /usr/share/nginx/html/public on EC2
    │   ├── index.html                   # Homepage
    │   ├── apply.html                   # Candidate application form
    │   ├── jobs.html                    # 17 open roles with filters
    │   ├── departments.html             # 8 department cards
    │   ├── onboarding.html              # 30-day timeline + registration form
    │   ├── css/style.css                # Dark-mode 2026 design system
    │   ├── js/main.js                   # Navbar, AJAX, filters, scroll reveal
    │   └── images/                      # Place downloaded S3 images here
    ├── includes/                        # → /usr/share/nginx/html/includes on EC2
    │   ├── db.php                       # RDS connection (update endpoint!)
    │   ├── submit_application.php       # Writes to candidates table
    │   └── submit_onboarding.php        # Writes to onboarding table
    └── nginx/
        └── talentpool.conf              # → /etc/nginx/conf.d/talentpool.conf
```

## Database Schema (3 tables)

- **candidates** — submitted job applications
- **onboarding** — new-joiner registration details
- **departments** — seeded reference table (8 rows)

Full CREATE TABLE statements are in Step 6 of the document.

## Before You Deploy

- Update `includes/db.php` with your RDS endpoint + password.
- Update `nginx/talentpool.conf` with your No-IP domain.
- Download 11 images from unsplash.com (list in Step 5 of the doc) and upload to your S3 bucket.
