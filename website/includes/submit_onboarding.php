<?php
/**
 * TalentPool — Submit Onboarding Handler
 * Accepts POST from onboarding.html and inserts into onboarding table.
 */

header("Content-Type: application/json");
require_once __DIR__ . "/db.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed."]);
    exit;
}

$name         = trim($_POST["name"] ?? "");
$employee_id  = trim($_POST["employee_id"] ?? "");
$department   = trim($_POST["department"] ?? "");
$joining_date = trim($_POST["joining_date"] ?? "");
$manager      = trim($_POST["manager"] ?? "");

if (!$name || !$employee_id || !$department || !$joining_date || !$manager) {
    echo json_encode(["status" => "error", "message" => "Please fill all required fields."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        INSERT INTO onboarding
          (name, employee_id, department, joining_date, manager)
        VALUES
          (:name, :employee_id, :department, :joining_date, :manager)
    ");
    $stmt->execute([
        ":name"         => $name,
        ":employee_id"  => $employee_id,
        ":department"   => $department,
        ":joining_date" => $joining_date,
        ":manager"      => $manager,
    ]);

    echo json_encode([
        "status"  => "success",
        "message" => "Registered! Your welcome kit is being prepared. See you on day one."
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "status"  => "error",
        "message" => "Could not complete registration. Please try again later."
    ]);
}
