# 🚀 Setup Guide — Two Ways to Run This Project

This project supports **two deployment paths**. Pick the one that matches your goal.

| Path | Time | Cost | Use case |
|---|---|---|---|
| **A — Local Demo** | 10 min | ₹0 | Quickly verify the code works on a laptop |
| **B — Full AWS Production** | ~90 min | ~₹315/day | Replicate the multi-AZ cloud architecture |

---

## 🅰️ Path A — Local Demo (10 min)

Run the entire app on your Mac/Linux laptop with PHP's built-in server and MySQL. No AWS account needed. Forms work, images load, everything functions.

### Prerequisites

```bash
# Mac (using Homebrew)
brew install php mysql
brew services start mysql

# Linux (Ubuntu/Debian)
sudo apt update
sudo apt install -y php php-mysql php-mbstring mysql-server
sudo systemctl start mysql

# Verify
php --version    # should print PHP 8.x
mysql --version  # should print mysql Ver 8.x
```

### Step 1 — Clone the repo

```bash
cd ~/Desktop
git clone https://github.com/satvik55/aws-talentpool-hr-platform.git
cd aws-talentpool-hr-platform
```

### Step 2 — Create the local MySQL database

```bash
# Mac (no password by default)
mysql -u root <<SQL
CREATE DATABASE talentpool_db;

USE talentpool_db;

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

CREATE TABLE onboarding (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    employee_id   VARCHAR(50)  NOT NULL UNIQUE,
    department    VARCHAR(100) NOT NULL,
    joining_date  DATE         NOT NULL,
    manager       VARCHAR(255) NOT NULL,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE departments (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500)
);

INSERT INTO departments (name, description) VALUES
('Engineering',     'Builds the TalentPool platform.'),
('Product',         'Owns the roadmap.'),
('Design',          'Crafts every pixel.'),
('Marketing',       'Tells the TalentPool story.'),
('Sales',           'Brings TalentPool to new customers.'),
('Data Science',    'Turns data into decisions.'),
('Human Resources', 'People first — always.'),
('Finance',         'Keeps the business healthy.');
SQL
```

If you set a MySQL root password during install, add `-p` to the command and enter it when prompted.

### Step 3 — Configure db.php for local MySQL

```bash
nano website/includes/db.php
```

Replace the contents with:

```php
<?php
$dbHost = "127.0.0.1";
$dbUser = "root";
$dbPass = "";          // your local MySQL root password (often empty on Mac)
$dbName = "talentpool_db";

try {
    $pdo = new PDO(
        "mysql:host=$dbHost;dbname=$dbName;charset=utf8mb4",
        $dbUser, $dbPass,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "DB connection failed."]);
    exit;
}
```

Save: `Ctrl + O`, Enter, `Ctrl + X`.

### Step 4 — Start the PHP server

```bash
cd website/public
php -S localhost:8000
```

You should see:
```
PHP 8.x Development Server started ...
Listening on http://localhost:8000
```

### Step 5 — Open in browser

Visit **http://localhost:8000**

You should see the homepage, all images loading from `images/` folder, all 5 pages working, and forms successfully writing to your local MySQL.

### Step 6 — Verify data flow

Submit the application form on `/apply.html`. Then in another terminal:

```bash
mysql -u root -e "USE talentpool_db; SELECT * FROM candidates;"
```

Your submission should appear as a new row.

### Stopping

`Ctrl + C` in the PHP server terminal. The database keeps your data — restart the server anytime.

---

## 🅱️ Path B — Full AWS Production Deployment (~90 min)

Recreate the multi-AZ architecture from scratch on AWS. This is what the architecture diagram shows: VPC across 3 AZs, EC2 Auto Scaling Group behind ALB, RDS MySQL, S3 for static assets.

> ⚠️ **Cost warning:** Running this 24/7 costs roughly ₹315/day (~₹9,500/month). When you're done demoing, follow [CLEANUP.md](CLEANUP.md) to tear it all down.

### Prerequisites

- AWS account with admin access
- AWS CLI configured (`aws configure`) OR willingness to use the Console UI
- An EC2 key pair named `mykey` in `ap-south-1` region (or change template parameter)
- A No-IP account (free) at [noip.com](https://noip.com) for DNS — optional

### Step 1 — Clone the repo

```bash
cd ~
git clone https://github.com/satvik55/aws-talentpool-hr-platform.git
cd aws-talentpool-hr-platform
```

### Step 2 — Deploy the CloudFormation stack

This creates VPC + 3 subnets across 3 AZs + IGW + route tables + security group + initial EC2.

**Console method:**
1. AWS Console → CloudFormation → Create stack → With new resources
2. Upload `cloudformation/template.yaml`
3. Stack name: `talentpool-infra`
4. Keep all default parameters → Next → Next → Submit
5. Wait ~3 min for `CREATE_COMPLETE`

**CLI method:**
```bash
aws cloudformation deploy \
    --template-file cloudformation/template.yaml \
    --stack-name talentpool-infra \
    --region ap-south-1
```

Note the EC2 public IP from the Outputs tab — call it `<EC2_IP>` for the rest of these steps.

### Step 3 — Create RDS MySQL

1. AWS Console → RDS → **Subnet groups** → Create
   - Name: `talentpool-db-subnets`
   - VPC: `MyVPC` (the one CloudFormation just created)
   - Add all 3 subnets

2. RDS → **Databases** → Create database
   - Engine: MySQL (Single-AZ for free tier)
   - Identifier: `db1`
   - Master username: `admin`
   - Master password: (set your own)
   - Instance class: `db.t3.micro`
   - Storage: 20 GB gp2
   - VPC: `MyVPC`
   - DB subnet group: `talentpool-db-subnets`
   - Public access: **No**
   - VPC security group: Create new → name it `DB-Sg1`
   - Uncheck: automated backups, encryption, auto minor upgrade
   - Enable: deletion protection

3. After creation (~5 min), edit `DB-Sg1` to allow inbound:
   - Type: MySQL/Aurora · Port: 3306
   - Source: the EC2 security group `InstanceSecurityGroup`

4. Note the RDS endpoint — call it `<RDS_ENDPOINT>`

### Step 4 — Create S3 bucket and upload images

1. S3 → Create bucket
   - Name: `talentpool-assets-<your-name>` (must be globally unique)
   - Region: `ap-south-1`
   - **Uncheck** the two policy-level "Block public access" toggles
2. Upload all 11 images from `website/public/images/` to the bucket root
3. Permissions tab → Bucket policy → paste this (replace bucket name):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "PublicReadForImages",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::talentpool-assets-<your-name>/*"
  }]
}
```

4. Test: open `https://talentpool-assets-<your-name>.s3.ap-south-1.amazonaws.com/dept-engineering.jpg` in browser — should load.

### Step 5 — Update HTML to use S3 (optional optimization)

If you want EC2 to be lighter (it doesn't serve image bytes), find-replace in HTML files:

```bash
# Mac/Linux
cd website/public
sed -i '' 's|images/|https://talentpool-assets-<your-name>.s3.ap-south-1.amazonaws.com/|g' index.html jobs.html departments.html
```

(For Linux, drop the `''` after `-i`.)

If you skip this step, EC2 will serve images from its local `images/` folder — this is fine and actually simpler.

### Step 6 — SSH into EC2 and install the web stack

```bash
ssh -i ~/.ssh/mykey.pem ec2-user@<EC2_IP>

# Run on EC2:
sudo hostnamectl set-hostname appsrv
sudo dnf update -y
sudo dnf install -y nginx php8.2 php-fpm php-mysqlnd php-pdo php-mbstring mariadb105
sudo systemctl enable --now nginx php-fpm
```

### Step 7 — Create database tables on RDS

```bash
# Still on EC2:
mysql -h <RDS_ENDPOINT> -u admin -p < /dev/stdin <<SQL
CREATE DATABASE talentpool_db;
USE talentpool_db;

CREATE TABLE candidates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    role_applied VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    experience VARCHAR(50) NOT NULL,
    work_mode VARCHAR(20) NOT NULL,
    message TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE onboarding (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    joining_date DATE NOT NULL,
    manager VARCHAR(255) NOT NULL,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500)
);

INSERT INTO departments (name, description) VALUES
('Engineering', 'Builds the platform.'),
('Product', 'Owns the roadmap.'),
('Design', 'Crafts every pixel.'),
('Marketing', 'Tells the story.'),
('Sales', 'Brings to new customers.'),
('Data Science', 'Turns data into decisions.'),
('Human Resources', 'People first.'),
('Finance', 'Keeps business healthy.');
SQL
```

### Step 8 — Deploy the website to EC2

From your **local Mac**:

```bash
cd ~/aws-talentpool-hr-platform

scp -i ~/.ssh/mykey.pem -r website/public website/includes website/nginx ec2-user@<EC2_IP>:~
```

Back on EC2, install:

```bash
sudo cp -r ~/public ~/includes /usr/share/nginx/html/
sudo cp ~/nginx/talentpool.conf /etc/nginx/conf.d/

sudo chown -R nginx:nginx /usr/share/nginx/html/public /usr/share/nginx/html/includes
sudo chmod -R 755 /usr/share/nginx/html/public /usr/share/nginx/html/includes
```

Edit `db.php` with real RDS credentials:

```bash
sudo nano /usr/share/nginx/html/includes/db.php
# Set $dbHost = "<RDS_ENDPOINT>"
# Set $dbPass = "your-rds-password"
```

### Step 9 — Configure DNS (optional)

1. noip.com → create hostname like `talentpool.hopto.org` → point at `<EC2_IP>`
2. Edit nginx config:
```bash
sudo nano /etc/nginx/conf.d/talentpool.conf
# Change: server_name talentpool.hopto.org;
```

### Step 10 — Test and start nginx

```bash
sudo nginx -t                    # must show "syntax is ok"
sudo systemctl restart nginx
```

Visit `http://<EC2_IP>` (or your No-IP domain) — site should load with images and working forms.

### Step 11 — Add the scaling layer (ALB + ASG)

#### 11.1 Create AMI from configured EC2

EC2 Console → Instances → right-click `VM1` → Image and templates → **Create image**
- Name: `WebApp`
- Wait ~3 min for the AMI to become Available

#### 11.2 Create Target Group

EC2 → Target Groups → Create
- Type: Instances
- Name: `Tar1`
- Protocol: HTTP / Port 80
- VPC: `MyVPC`
- Health check path: `/`
- **Don't register any targets** — ASG will handle it

#### 11.3 Create Application Load Balancer

EC2 → Load Balancers → Create → Application Load Balancer
- Name: `TalentPool-ALB`
- Scheme: Internet-facing
- VPC: `MyVPC`
- Mappings: select all 3 AZs (Subnet1, Subnet2, Subnet3)
- Security group: `InstanceSecurityGroup`
- Listener: HTTP:80 → forward to `Tar1`

#### 11.4 Create Launch Template

EC2 → Launch Templates → Create
- Name: `TalentPool-LT`
- AMI: select your `WebApp` AMI
- Instance type: `t3.small`
- Key pair: `mykey`
- Security group: `InstanceSecurityGroup`
- Advanced → enable auto-assign public IP

#### 11.5 Create Auto Scaling Group

EC2 → Auto Scaling Groups → Create
- Name: `TalentPool-ASG`
- Launch template: `TalentPool-LT`
- VPC: `MyVPC`, all 3 subnets
- Attach to existing load balancer → `Tar1`
- Health checks: EC2 + ELB, grace 300s
- Desired: 2, Min: 2, Max: 4
- Scaling policy: Target tracking on Average CPU at 50%

#### 11.6 Update DNS to point at ALB

If using No-IP, update the hostname's IP to match the ALB's IPv4 (or use a CNAME pointing at the ALB DNS name).

### Done

Visit your domain — traffic now load-balances across 2+ instances in 2+ AZs. Try form submissions; verify they hit RDS:

```bash
mysql -h <RDS_ENDPOINT> -u admin -p -e "USE talentpool_db; SELECT * FROM candidates;"
```

---

## 🧹 When You're Done — Tear Down to Save Money

See [CLEANUP.md](CLEANUP.md) for the hybrid CloudFormation cleanup that reduces costs to ₹0/month.

Quick version: delete in this order — ASG → ALB → Target Group → Launch Template → AMI → Snapshots → RDS → DB Subnet Group → S3 (empty first) → DB-Sg1 SG → CloudFormation stack.

---

## 📚 Learning Outcomes

By the time you finish Path B, you'll have hands-on practice with:

- **CloudFormation** — VPC, subnets, IGW, route tables, SG, EC2 as IaC
- **VPC networking** — multi-AZ subnets, public routing, security group chaining
- **RDS** — managed database, subnet groups, deletion protection, SG-based access control
- **S3** — bucket policies, public-read access, static asset hosting
- **EC2 + AMI** — golden image pattern, baking an AMI from a configured instance
- **Application Load Balancer** — listener rules, health checks, target groups
- **Auto Scaling Group** — Launch Templates, scaling policies, multi-AZ distribution
- **Linux ops** — Nginx config, PHP-FPM, MariaDB client, systemctl
- **PHP/PDO** — prepared statements, JSON APIs, AJAX form handlers

That's a complete cloud-engineer portfolio piece in one project.
