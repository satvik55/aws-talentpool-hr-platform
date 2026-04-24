<?php
/**
 * TalentPool — Submit Application Handler
 * Accepts POST from apply.html and inserts into candidates table.
 */

header("Content-Type: application/json");
require_once __DIR__ . "/db.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed."]);
    exit;
}

// Sanitize + collect
$name       = trim($_POST["name"] ?? "");
$email      = trim($_POST["email"] ?? "");
$phone      = trim($_POST["phone"] ?? "");
$role       = trim($_POST["role"] ?? "");
$department = trim($_POST["department"] ?? "");
$experience = trim($_POST["experience"] ?? "");
$work_mode  = trim($_POST["work_mode"] ?? "");
$message    = trim($_POST["message"] ?? "");

// Validate
if (!$name || !$email || !$phone || !$role || !$department || !$experience || !$work_mode) {
    echo json_encode(["status" => "error", "message" => "Please fill all required fields."]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["status" => "error", "message" => "Please enter a valid email address."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        INSERT INTO candidates
          (name, email, phone, role_applied, department, experience, work_mode, message)
        VALUES
          (:name, :email, :phone, :role, :department, :experience, :work_mode, :message)
    ");
    $stmt->execute([
        ":name"       => $name,
        ":email"      => $email,
        ":phone"      => $phone,
        ":role"       => $role,
        ":department" => $department,
        ":experience" => $experience,
        ":work_mode"  => $work_mode,
        ":message"    => $message,
    ]);

    echo json_encode([
        "status"  => "success",
        "message" => "Application received! Our talent team will reach out within 48 hours."
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status"  => "error",
        "message" => "Could not save your application. Please try again later."
    ]);
}
