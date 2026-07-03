-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jul 03, 2026 at 10:35 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `mfc_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `consignees`
--

CREATE TABLE `consignees` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `gstin` varchar(20) DEFAULT NULL,
  `pan` varchar(10) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `consignees`
--

INSERT INTO `consignees` (`id`, `name`, `gstin`, `pan`, `phone`, `email`, `address`, `city`, `state`, `is_active`, `created_at`) VALUES
(1, 'Bajaj Auto Ltd', '27AAACB1866J1ZP', NULL, '9820011001', 'logistics@bajaj.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(2, 'Tata Steel Ltd', '27AABCT1518Q1ZP', NULL, '9820022002', 'supply@tatasteel.com', NULL, 'Mumbai', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(3, 'Reliance Industries Ltd', '27AAACR5055K1ZT', NULL, '9820033003', 'freight@reliance.com', NULL, 'Mumbai', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(4, 'Mahindra & Mahindra', '27AABCM4640G1ZC', NULL, '9820044004', 'logistics@mahindra.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(5, 'Thermax Ltd', '27AAACT4783H1ZQ', NULL, '9820055005', 'supply@thermax.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(6, 'Kirloskar Brothers', '27AAACK3824F1ZP', NULL, '9820066006', 'freight@kirloskar.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(7, 'L&T Construction', '27AAACL3053A1ZG', NULL, '9820077007', 'logistics@lnt.com', NULL, 'Mumbai', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(8, 'Godrej Industries', '27AAACG1682H1ZP', NULL, '9820088008', 'supply@godrej.com', NULL, 'Mumbai', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(9, 'Bharat Forge Ltd', '27AAACB1244G1ZC', NULL, '9820099009', 'freight@bharatforge.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44'),
(10, 'TATA Motors Ltd', '27AAACT2727Q1ZC', NULL, '9820100010', 'logistics@tatamotors.com', NULL, 'Pune', 'Maharashtra', 1, '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `drivers`
--

CREATE TABLE `drivers` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `license_number` varchar(50) DEFAULT NULL,
  `license_expiry` date DEFAULT NULL,
  `badge_number` varchar(50) DEFAULT NULL,
  `badge_expiry` date DEFAULT NULL,
  `aadhaar` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `salary_type` enum('monthly','per_trip','per_km') DEFAULT 'monthly',
  `base_salary` decimal(10,2) DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `drivers`
--

INSERT INTO `drivers` (`id`, `name`, `phone`, `license_number`, `license_expiry`, `badge_number`, `badge_expiry`, `aadhaar`, `address`, `is_active`, `salary_type`, `base_salary`, `created_at`) VALUES
(1, 'Mahesh Shinde', '9823100001', 'MH1420200012345', '2027-06-30', 'B123456', '2026-09-30', '234567890123', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(2, 'Sunil Jadhav', '9823200002', 'MH1420190023456', '2026-08-15', 'B234567', '2026-12-31', '345678901234', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(3, 'Ramesh Patil', '9823300003', 'MH1420210034567', '2028-03-20', 'B345678', '2027-03-31', '456789012345', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(4, 'Dinesh Kumar', '9823400004', 'MH1420180045678', '2026-04-10', 'B456789', '2026-06-30', '567890123456', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(5, 'Prakash Mane', '9823500005', 'MH1420220056789', '2029-01-15', 'B567890', '2027-09-30', '678901234567', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(6, 'Santosh Yadav', '9823600006', 'MH1420200067890', '2027-11-30', 'B678901', '2026-11-30', '789012345678', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(7, 'Vijay Kamble', '9823700007', 'MH1420190078901', '2026-07-25', 'B789012', '2027-01-31', '890123456789', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(8, 'Anil Deshmukh', '9823800008', 'MH1420210089012', '2028-09-10', 'B890123', '2027-06-30', '901234567890', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(9, 'Ganesh Salve', '9823900009', 'MH1420200090123', '2027-04-20', 'B901234', '2026-08-31', '012345678901', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44'),
(10, 'Raju Thorat', '9823000010', 'MH1420180001234', '2025-12-31', 'B012345', '2026-03-31', '123456789012', NULL, 1, 'monthly', 10000.00, '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `invoices`
--

CREATE TABLE `invoices` (
  `id` int(11) NOT NULL,
  `invoice_number` varchar(100) NOT NULL,
  `invoice_date` date NOT NULL,
  `consignee_id` int(11) DEFAULT NULL,
  `trip_ids` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`trip_ids`)),
  `subtotal` decimal(12,2) DEFAULT 0.00,
  `gst_amount` decimal(10,2) DEFAULT 0.00,
  `total_amount` decimal(12,2) DEFAULT 0.00,
  `amount_paid` decimal(12,2) DEFAULT 0.00,
  `payment_status` enum('unpaid','partial','paid') DEFAULT 'unpaid',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `invoices`
--

INSERT INTO `invoices` (`id`, `invoice_number`, `invoice_date`, `consignee_id`, `trip_ids`, `subtotal`, `gst_amount`, `total_amount`, `amount_paid`, `payment_status`, `notes`, `created_at`) VALUES
(1, 'INV/2026-27/001', '2026-04-05', 1, '[1]', 46000.00, 0.00, 46000.00, 46000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(2, 'INV/2026-27/002', '2026-04-12', 2, '[2]', 120000.00, 14400.00, 134400.00, 134400.00, 'paid', NULL, '2026-07-01 12:44:44'),
(3, 'INV/2026-27/003', '2026-04-20', 4, '[3]', 38000.00, 0.00, 38000.00, 38000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(4, 'INV/2026-27/004', '2026-05-03', 5, '[4]', 58000.00, 0.00, 58000.00, 58000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(5, 'INV/2026-27/005', '2026-05-15', 3, '[5]', 282000.00, 33600.00, 315600.00, 315600.00, 'paid', NULL, '2026-07-01 12:44:44'),
(6, 'INV/2026-27/006', '2026-05-22', 6, '[6]', 42000.00, 0.00, 42000.00, 42000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(7, 'INV/2026-27/007', '2026-06-02', 7, '[7]', 170000.00, 19800.00, 189800.00, 189800.00, 'paid', NULL, '2026-07-01 12:44:44'),
(8, 'INV/2026-27/008', '2026-06-10', 8, '[8]', 52500.00, 0.00, 52500.00, 52500.00, 'paid', NULL, '2026-07-01 12:44:44'),
(9, 'INV/2026-27/009', '2026-06-18', 9, '[9]', 100000.00, 0.00, 100000.00, 60000.00, 'partial', NULL, '2026-07-01 12:44:44'),
(10, 'INV/2026-27/010', '2026-06-25', 10, '[10]', 32000.00, 0.00, 32000.00, 32000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(11, 'INV/2026-27/011', '2026-04-08', 2, '[11]', 65000.00, 0.00, 65000.00, 65000.00, 'paid', NULL, '2026-07-01 12:44:44'),
(12, 'INV/2026-27/012', '2026-04-25', 4, '[12]', 75000.00, 0.00, 75000.00, 55000.00, 'partial', NULL, '2026-07-01 12:44:44'),
(13, 'INV/2026-27/013', '2026-05-08', 5, '[13]', 85000.00, 10200.00, 95200.00, 50000.00, 'partial', NULL, '2026-07-01 12:44:44'),
(14, 'INV/2026-27/014', '2026-05-18', 6, '[14]', 80000.00, 9600.00, 89600.00, 89600.00, 'paid', NULL, '2026-07-01 12:44:44'),
(15, 'INV/2026-27/015', '2026-06-05', 3, '[15]', 80000.00, 0.00, 80000.00, 55000.00, 'partial', NULL, '2026-07-01 12:44:44'),
(16, 'INV/2026-27/016', '2026-06-20', 9, '[16]', 73000.00, 0.00, 73000.00, 55000.00, 'partial', NULL, '2026-07-01 12:44:44'),
(17, 'INV/2026-27/017', '2026-07-02', 7, '[17]', 69900.00, 0.00, 69900.00, 68900.00, 'partial', 'Auto-generated for trip MFC/2026-27/017', '2026-07-02 13:02:12');

-- --------------------------------------------------------

--
-- Table structure for table `maintenance_logs`
--

CREATE TABLE `maintenance_logs` (
  `id` int(11) NOT NULL,
  `truck_id` int(11) NOT NULL,
  `log_type` varchar(50) DEFAULT NULL,
  `service_date` date DEFAULT NULL,
  `odometer` int(11) DEFAULT 0,
  `cost` decimal(10,2) DEFAULT 0.00,
  `vendor_name` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `maintenance_logs`
--

INSERT INTO `maintenance_logs` (`id`, `truck_id`, `log_type`, `service_date`, `odometer`, `cost`, `vendor_name`, `description`, `created_at`) VALUES
(1, 1, 'servicing', '2026-04-10', 85000, 12000.00, 'Tata Authorized - Pune', 'Full service — oil, filters, brake check', '2026-07-01 12:44:44'),
(2, 1, 'fuel', '2026-04-05', 84200, 4500.00, 'HP Petrol Pump Nigdi', '90 litres diesel', '2026-07-01 12:44:44'),
(3, 1, 'fuel', '2026-05-15', 87500, 5200.00, 'HP Petrol Pump Khopoli', '104 litres diesel', '2026-07-01 12:44:44'),
(4, 2, 'repair', '2026-04-18', 72000, 8500.00, 'Shri Ganesh Auto Works', 'Clutch plate replacement', '2026-07-01 12:44:44'),
(5, 2, 'fuel', '2026-04-12', 71800, 14000.00, 'BPCL Pump Mumbai', '280 litres diesel', '2026-07-01 12:44:44'),
(6, 2, 'servicing', '2026-05-20', 74500, 9500.00, 'AL Service Centre Pune', 'Periodic service 75k km', '2026-07-01 12:44:44'),
(7, 3, 'fuel', '2026-04-20', 38000, 4200.00, 'Indian Oil - Nashik Road', '84 litres diesel', '2026-07-01 12:44:44'),
(8, 3, 'repair', '2026-05-10', 39200, 3200.00, 'Mahindra Workshop Pune', 'Front tyre puncture repair, alignment', '2026-07-01 12:44:44'),
(9, 4, 'servicing', '2026-05-05', 95000, 15000.00, 'Tata Motors Authorised', 'Major service 95k km — injectors cleaned', '2026-07-01 12:44:44'),
(10, 4, 'fuel', '2026-05-15', 95500, 32000.00, 'Multiple pumps Delhi run', '640 litres diesel', '2026-07-01 12:44:44'),
(11, 5, 'fuel', '2026-05-22', 22000, 5200.00, 'HP Pump Pune', '104 litres diesel', '2026-07-01 12:44:44'),
(12, 5, 'repair', '2026-06-08', 24500, 2800.00, 'Eicher Workshop', 'Brake pads replacement rear axle', '2026-07-01 12:44:44'),
(13, 6, 'servicing', '2026-06-01', 58000, 11000.00, 'Bharat Benz Dealer Pune', 'Service 60k km — oil change, filters', '2026-07-01 12:44:44'),
(14, 6, 'fuel', '2026-06-10', 58800, 7200.00, 'HP Petrol Pump Nigdi', '144 litres diesel', '2026-07-01 12:44:44'),
(15, 7, 'repair', '2026-04-25', 145000, 4500.00, 'Local Workshop Nigdi', 'Minor body repair, headlight replaced', '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `owner_payments`
--

CREATE TABLE `owner_payments` (
  `id` int(11) NOT NULL,
  `trip_id` int(11) NOT NULL,
  `owner_name` varchar(255) NOT NULL,
  `owner_phone` varchar(20) DEFAULT NULL,
  `truck_number` varchar(50) DEFAULT NULL,
  `freight_amount` decimal(10,2) DEFAULT 0.00,
  `commission_amount` decimal(10,2) DEFAULT 0.00,
  `payable_amount` decimal(10,2) DEFAULT 0.00,
  `advance_paid` decimal(10,2) DEFAULT 0.00,
  `balance_due` decimal(10,2) DEFAULT 0.00,
  `status` enum('pending','advance_paid','settled') DEFAULT 'pending',
  `notes` text DEFAULT NULL,
  `settled_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `owner_payments`
--

INSERT INTO `owner_payments` (`id`, `trip_id`, `owner_name`, `owner_phone`, `truck_number`, `freight_amount`, `commission_amount`, `payable_amount`, `advance_paid`, `balance_due`, `status`, `notes`, `settled_at`, `created_at`) VALUES
(1, 11, 'Namdev Jadhav', '9834567001', 'MH04GH7788', 65000.00, 3250.00, 61750.00, 61750.00, 0.00, 'settled', NULL, NULL, '2026-07-01 12:44:44'),
(2, 12, 'Pratap Singh', '9834567002', 'MH09IJ9900', 75000.00, 6000.00, 69000.00, 55000.00, 14000.00, 'advance_paid', NULL, NULL, '2026-07-01 12:44:44'),
(3, 13, 'Rajesh Tiwari', '9834567003', 'MH12KL5566', 85000.00, 8500.00, 76500.00, 0.00, 76500.00, 'pending', NULL, NULL, '2026-07-01 12:44:44'),
(4, 14, 'Dinesh Rao', '9834567004', 'KA03MN1122', 80000.00, 5600.00, 74400.00, 74400.00, 0.00, 'settled', NULL, NULL, '2026-07-01 12:44:44'),
(5, 15, 'Suresh Kadam', '9834567005', 'MH46OP3344', 80000.00, 4800.00, 75200.00, 40000.00, 35200.00, 'advance_paid', NULL, NULL, '2026-07-01 12:44:44'),
(6, 16, 'Vikram Pawar', '9834567006', 'MH14QR7788', 73000.00, 3650.00, 69350.00, 55000.00, 14350.00, 'advance_paid', NULL, NULL, '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `id` int(11) NOT NULL,
  `business_name` varchar(255) DEFAULT 'Mumbai Freight Carriers',
  `owner_name` varchar(255) DEFAULT 'Owner',
  `gstin` varchar(20) DEFAULT '27DAPPS1266E1ZF',
  `pan` varchar(10) DEFAULT 'DAPPS1266E',
  `phone` varchar(20) DEFAULT '9999999999',
  `email` varchar(100) DEFAULT '',
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT 'Nigdi',
  `state` varchar(100) DEFAULT 'Maharashtra',
  `bank_name` varchar(100) DEFAULT 'ICICI Bank',
  `bank_account` varchar(50) DEFAULT '000000000000',
  `bank_ifsc` varchar(20) DEFAULT 'ICIC0002305',
  `driver_pay_per_km` decimal(8,2) DEFAULT 5.00,
  `default_commission_percent` decimal(5,2) DEFAULT 10.00,
  `gst_default` varchar(20) DEFAULT 'exempt',
  `invoice_prefix` varchar(20) DEFAULT 'INV',
  `trip_number_prefix` varchar(20) DEFAULT 'MFC',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`id`, `business_name`, `owner_name`, `gstin`, `pan`, `phone`, `email`, `address`, `city`, `state`, `bank_name`, `bank_account`, `bank_ifsc`, `driver_pay_per_km`, `default_commission_percent`, `gst_default`, `invoice_prefix`, `trip_number_prefix`, `updated_at`) VALUES
(1, 'Mumbai Freight Carriers', 'Suresh Patil', '27DAPPS1266E1ZF', 'DAPPS1266E', '9823456789', '', 'Plot No 45, Industrial Area, Nigdi', 'Pune', 'Maharashtra', 'ICICI Bank', '628005180001', 'ICIC0002305', 17.00, 5.00, 'exempt', 'INV', 'MFC', '2026-07-02 12:56:53');

-- --------------------------------------------------------

--
-- Table structure for table `trips`
--

CREATE TABLE `trips` (
  `id` int(11) NOT NULL,
  `trip_number` varchar(50) NOT NULL,
  `lr_number` varchar(100) DEFAULT NULL,
  `trip_date` date NOT NULL,
  `trip_type` enum('owned','brokerage') DEFAULT 'owned',
  `truck_id` int(11) DEFAULT NULL,
  `driver_id` int(11) DEFAULT NULL,
  `broker_owner_name` varchar(255) DEFAULT NULL,
  `broker_owner_phone` varchar(20) DEFAULT NULL,
  `broker_truck_number` varchar(50) DEFAULT NULL,
  `broker_driver_name` varchar(255) DEFAULT NULL,
  `commission_percent` decimal(5,2) DEFAULT 0.00,
  `commission_amount` decimal(10,2) DEFAULT 0.00,
  `broker_advance_paid` decimal(10,2) DEFAULT 0.00,
  `broker_final_paid` decimal(10,2) DEFAULT 0.00,
  `broker_payment_status` enum('pending','advance_paid','settled') DEFAULT 'pending',
  `consignee_id` int(11) DEFAULT NULL,
  `from_location` varchar(255) DEFAULT NULL,
  `to_location` varchar(255) DEFAULT NULL,
  `distance_km` decimal(8,2) DEFAULT 0.00,
  `weight_tons` decimal(8,2) DEFAULT 0.00,
  `freight_amount` decimal(10,2) DEFAULT 0.00,
  `advance_paid` decimal(10,2) DEFAULT 0.00,
  `final_settlement` decimal(12,2) DEFAULT 0.00,
  `balance_due` decimal(10,2) DEFAULT 0.00,
  `detention_charges` decimal(10,2) DEFAULT 0.00,
  `kata_charges` decimal(10,2) DEFAULT 0.00,
  `loading_charges` decimal(10,2) DEFAULT 0.00,
  `unloading_charges` decimal(10,2) DEFAULT 0.00,
  `gst_type` enum('cgst_sgst','igst','exempt') DEFAULT 'exempt',
  `gst_rate` decimal(5,2) DEFAULT 0.00,
  `gst_amount` decimal(10,2) DEFAULT 0.00,
  `driver_extra_pay` decimal(10,2) DEFAULT 0.00,
  `status` enum('planned','in_progress','completed','cancelled') DEFAULT 'planned',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trips`
--

INSERT INTO `trips` (`id`, `trip_number`, `lr_number`, `trip_date`, `trip_type`, `truck_id`, `driver_id`, `broker_owner_name`, `broker_owner_phone`, `broker_truck_number`, `broker_driver_name`, `commission_percent`, `commission_amount`, `broker_advance_paid`, `broker_final_paid`, `broker_payment_status`, `consignee_id`, `from_location`, `to_location`, `distance_km`, `weight_tons`, `freight_amount`, `advance_paid`, `final_settlement`, `balance_due`, `detention_charges`, `kata_charges`, `loading_charges`, `unloading_charges`, `gst_type`, `gst_rate`, `gst_amount`, `driver_extra_pay`, `status`, `notes`, `created_at`) VALUES
(1, 'MFC/2026-27/001', 'MFC/2026-27/001', '2026-04-05', 'owned', 1, 1, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 1, 'Pune', 'Mumbai', 150.00, 18.50, 45000.00, 45000.00, 0.00, 0.00, 0.00, 0.00, 500.00, 500.00, 'exempt', 0.00, 0.00, 750.00, 'completed', NULL, '2026-07-01 12:44:44'),
(2, 'MFC/2026-27/002', 'MFC/2026-27/002', '2026-04-12', 'owned', 2, 2, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 2, 'Mumbai', 'Goa', 600.00, 22.00, 120000.00, 80000.00, 40000.00, 0.00, 1000.00, 0.00, 0.00, 0.00, 'igst', 12.00, 14400.00, 3000.00, 'completed', NULL, '2026-07-01 12:44:44'),
(3, 'MFC/2026-27/003', 'MFC/2026-27/003', '2026-04-20', 'owned', 3, 3, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 4, 'Pune', 'Nashik', 210.00, 12.00, 38000.00, 38000.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 1050.00, 'completed', NULL, '2026-07-01 12:44:44'),
(4, 'MFC/2026-27/004', 'MFC/2026-27/004', '2026-05-03', 'owned', 1, 4, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 5, 'Pune', 'Aurangabad', 250.00, 20.00, 55000.00, 35000.00, 23000.00, 0.00, 2000.00, 0.00, 500.00, 500.00, 'exempt', 0.00, 0.00, 1250.00, 'completed', NULL, '2026-07-01 12:44:44'),
(5, 'MFC/2026-27/005', 'MFC/2026-27/005', '2026-05-15', 'owned', 4, 5, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 3, 'Mumbai', 'Delhi', 1400.00, 25.00, 280000.00, 150000.00, 130000.00, 0.00, 0.00, 0.00, 1000.00, 1000.00, 'igst', 12.00, 33600.00, 7000.00, 'completed', NULL, '2026-07-01 12:44:44'),
(6, 'MFC/2026-27/006', 'MFC/2026-27/006', '2026-05-22', 'owned', 5, 1, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 6, 'Pune', 'Kolhapur', 230.00, 16.00, 42000.00, 42000.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 1150.00, 'completed', NULL, '2026-07-01 12:44:44'),
(7, 'MFC/2026-27/007', 'MFC/2026-27/007', '2026-06-02', 'owned', 2, 6, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 7, 'Mumbai', 'Nagpur', 830.00, 24.00, 165000.00, 100000.00, 65000.00, 0.00, 3000.00, 0.00, 1000.00, 1000.00, 'igst', 12.00, 19800.00, 4150.00, 'completed', NULL, '2026-07-01 12:44:44'),
(8, 'MFC/2026-27/008', 'MFC/2026-27/008', '2026-06-10', 'owned', 6, 7, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 8, 'Pune', 'Solapur', 290.00, 14.00, 52000.00, 35000.00, 17500.00, 0.00, 0.00, 0.00, 500.00, 0.00, 'exempt', 0.00, 0.00, 1450.00, 'in_progress', NULL, '2026-07-01 12:44:44'),
(9, 'MFC/2026-27/009', 'MFC/2026-27/009', '2026-06-18', 'owned', 3, 8, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 9, 'Pune', 'Hyderabad', 560.00, 20.00, 98000.00, 60000.00, 0.00, 38000.00, 1500.00, 0.00, 0.00, 500.00, 'exempt', 0.00, 0.00, 2800.00, 'in_progress', NULL, '2026-07-01 12:44:44'),
(10, 'MFC/2026-27/010', 'MFC/2026-27/010', '2026-06-25', 'owned', 1, 9, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 10, 'Mumbai', 'Pune', 150.00, 18.00, 32000.00, 32000.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 750.00, 'completed', NULL, '2026-07-01 12:44:44'),
(11, 'MFC/2026-27/011', 'MFC/2026-27/011', '2026-04-08', 'brokerage', NULL, NULL, 'Namdev Jadhav', '9834567001', 'MH04GH7788', 'Kishor More', 5.00, 3250.00, 35000.00, 0.00, 'settled', 2, 'Pune', 'Mumbai', 150.00, 15.00, 65000.00, 65000.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 0.00, 'completed', NULL, '2026-07-01 12:44:44'),
(12, 'MFC/2026-27/012', 'MFC/2026-27/012', '2026-04-25', 'brokerage', NULL, NULL, 'Pratap Singh', '9834567002', 'MH09IJ9900', 'Suresh Bhat', 8.00, 6000.00, 55000.00, 0.00, 'advance_paid', 4, 'Nashik', 'Pune', 210.00, 18.00, 75000.00, 55000.00, 0.00, 20000.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 0.00, 'completed', NULL, '2026-07-01 12:44:44'),
(13, 'MFC/2026-27/013', 'MFC/2026-27/013', '2026-05-08', 'brokerage', NULL, NULL, 'Rajesh Tiwari', '9834567003', 'MH12KL5566', 'Mohan Verma', 10.00, 8500.00, 0.00, 0.00, 'pending', 5, 'Mumbai', 'Goa', 600.00, 22.00, 85000.00, 50000.00, 0.00, 35000.00, 0.00, 0.00, 0.00, 0.00, 'igst', 12.00, 10200.00, 0.00, 'completed', NULL, '2026-07-01 12:44:44'),
(14, 'MFC/2026-27/014', 'MFC/2026-27/014', '2026-05-18', 'brokerage', NULL, NULL, 'Dinesh Rao', '9834567004', 'KA03MN1122', 'Arun Kumar', 7.00, 5600.00, 80000.00, 0.00, 'settled', 6, 'Pune', 'Bangalore', 850.00, 24.00, 80000.00, 80000.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 'igst', 12.00, 9600.00, 0.00, 'completed', NULL, '2026-07-01 12:44:44'),
(15, 'MFC/2026-27/015', 'MFC/2026-27/015', '2026-06-05', 'brokerage', NULL, NULL, 'Suresh Kadam', '9834567005', 'MH46OP3344', 'Ravi Naik', 6.00, 4800.00, 40000.00, 0.00, 'advance_paid', 3, 'Mumbai', 'Nagpur', 830.00, 20.00, 80000.00, 55000.00, 0.00, 25000.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 0.00, 'in_progress', NULL, '2026-07-01 12:44:44'),
(16, 'MFC/2026-27/016', 'MFC/2026-27/016', '2026-06-20', 'brokerage', NULL, NULL, 'Vikram Pawar', '9834567006', 'MH14QR7788', 'Ganesh Pol', 5.00, 3650.00, 55000.00, 0.00, 'advance_paid', 9, 'Pune', 'Hyderabad', 560.00, 22.00, 73000.00, 55000.00, 0.00, 18000.00, 0.00, 0.00, 0.00, 0.00, 'exempt', 0.00, 0.00, 0.00, 'completed', NULL, '2026-07-01 12:44:44'),
(17, 'TRIP-020530', 'MFC/2026-27/017', '2026-07-02', 'owned', 6, 1, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 'pending', 7, 'Mumbai', 'Satara', 250.00, 40.00, 67000.00, 47000.00, 21900.00, 1000.00, 0.00, 500.00, 1200.00, 1200.00, 'exempt', 0.00, 0.00, 4250.00, 'in_progress', 'NA', '2026-07-02 13:02:12');

-- --------------------------------------------------------

--
-- Table structure for table `trip_expenses`
--

CREATE TABLE `trip_expenses` (
  `id` int(11) NOT NULL,
  `trip_id` int(11) NOT NULL,
  `expense_type` varchar(100) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT 0.00,
  `description` text DEFAULT NULL,
  `expense_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trip_expenses`
--

INSERT INTO `trip_expenses` (`id`, `trip_id`, `expense_type`, `amount`, `description`, `expense_date`, `created_at`) VALUES
(1, 1, 'diesel', 4500.00, 'Fuel fill - Pune depot', '2026-04-05', '2026-07-01 12:44:44'),
(2, 1, 'toll', 820.00, 'Mumbai expressway toll', '2026-04-05', '2026-07-01 12:44:44'),
(3, 2, 'diesel', 14000.00, 'Fuel fill - Mumbai', '2026-04-12', '2026-07-01 12:44:44'),
(4, 2, 'toll', 2800.00, 'Goa highway tolls', '2026-04-12', '2026-07-01 12:44:44'),
(5, 2, 'other', 1200.00, 'Driver food & stay', '2026-04-13', '2026-07-01 12:44:44'),
(6, 3, 'diesel', 4200.00, 'Fuel fill - Pune', '2026-04-20', '2026-07-01 12:44:44'),
(7, 3, 'toll', 650.00, 'Nashik highway toll', '2026-04-20', '2026-07-01 12:44:44'),
(8, 4, 'diesel', 5800.00, 'Fuel fill', '2026-05-03', '2026-07-01 12:44:44'),
(9, 4, 'toll', 980.00, 'Aurangabad tolls', '2026-05-03', '2026-07-01 12:44:44'),
(10, 5, 'diesel', 32000.00, 'Fuel - multiple stops', '2026-05-15', '2026-07-01 12:44:44'),
(11, 5, 'toll', 6800.00, 'Delhi highway tolls', '2026-05-15', '2026-07-01 12:44:44'),
(12, 5, 'other', 3500.00, 'Driver accommodation 2 nights', '2026-05-16', '2026-07-01 12:44:44'),
(13, 5, 'rto', 2000.00, 'Border checkpost charges', '2026-05-16', '2026-07-01 12:44:44'),
(14, 6, 'diesel', 5200.00, 'Fuel fill - Pune', '2026-05-22', '2026-07-01 12:44:44'),
(15, 6, 'toll', 740.00, 'Kolhapur highway toll', '2026-05-22', '2026-07-01 12:44:44'),
(16, 7, 'diesel', 19500.00, 'Fuel - Nagpur run', '2026-06-02', '2026-07-01 12:44:44'),
(17, 7, 'toll', 3800.00, 'Nagpur expressway tolls', '2026-06-02', '2026-07-01 12:44:44'),
(18, 7, 'other', 1800.00, 'Driver stay - 1 night', '2026-06-02', '2026-07-01 12:44:44'),
(19, 8, 'diesel', 7200.00, 'Fuel fill', '2026-06-10', '2026-07-01 12:44:44'),
(20, 8, 'toll', 1100.00, 'Solapur highway toll', '2026-06-10', '2026-07-01 12:44:44'),
(21, 9, 'diesel', 13500.00, 'Fuel fill - Pune & en route', '2026-06-18', '2026-07-01 12:44:44'),
(22, 9, 'toll', 2600.00, 'Hyderabad highway tolls', '2026-06-18', '2026-07-01 12:44:44'),
(23, 10, 'diesel', 3800.00, 'Fuel fill - Mumbai', '2026-06-25', '2026-07-01 12:44:44'),
(24, 10, 'toll', 620.00, 'Expressway toll', '2026-06-25', '2026-07-01 12:44:44'),
(25, 17, 'diesel', 7000.00, 'Diesel At Kalmboli', '2026-07-02', '2026-07-02 13:02:12'),
(26, 17, 'toll', 2000.00, 'Toll', '2026-07-02', '2026-07-02 13:02:12');

-- --------------------------------------------------------

--
-- Table structure for table `trucks`
--

CREATE TABLE `trucks` (
  `id` int(11) NOT NULL,
  `truck_number` varchar(50) NOT NULL,
  `truck_type` varchar(100) DEFAULT NULL,
  `wheel_count` varchar(10) DEFAULT '10',
  `make` varchar(100) DEFAULT NULL,
  `model` varchar(100) DEFAULT NULL,
  `year` int(11) DEFAULT NULL,
  `rc_expiry` date DEFAULT NULL,
  `puc_expiry` date DEFAULT NULL,
  `fitness_expiry` date DEFAULT NULL,
  `insurance_expiry` date DEFAULT NULL,
  `permit_expiry` date DEFAULT NULL,
  `state_permit_expiry` date DEFAULT NULL,
  `loan_amount` decimal(12,2) DEFAULT 0.00,
  `loan_emi` decimal(10,2) DEFAULT 0.00,
  `loan_start_date` date DEFAULT NULL,
  `loan_tenure_months` int(11) DEFAULT 0,
  `loan_paid_emis` int(11) DEFAULT 0,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trucks`
--

INSERT INTO `trucks` (`id`, `truck_number`, `truck_type`, `wheel_count`, `make`, `model`, `year`, `rc_expiry`, `puc_expiry`, `fitness_expiry`, `insurance_expiry`, `permit_expiry`, `state_permit_expiry`, `loan_amount`, `loan_emi`, `loan_start_date`, `loan_tenure_months`, `loan_paid_emis`, `is_active`, `created_at`) VALUES
(1, 'MH12AB1234', '14 Wheeler Heavy', '14', 'Tata', 'Prima 4028.S', 2021, '2027-03-31', '2026-09-30', '2027-03-31', '2026-12-31', '2026-09-30', NULL, 2500000.00, 48000.00, '2021-04-01', 60, 38, 1, '2026-07-01 12:44:44'),
(2, 'MH12CD5678', '10 Wheeler', '10', 'Ashok Leyland', 'U-3718', 2020, '2025-11-15', '2026-04-20', '2026-08-10', '2026-07-01', '2026-12-25', NULL, 1800000.00, 35000.00, '2020-06-01', 60, 49, 1, '2026-07-01 12:44:44'),
(3, 'MH14XY9900', '6 Wheeler', '6', 'Mahindra', 'Furio 14', 2022, '2027-05-20', '2026-03-10', '2027-06-22', '2026-09-30', '2026-11-14', NULL, 0.00, 0.00, NULL, 0, 0, 1, '2026-07-01 12:44:44'),
(4, 'MH12EF3456', '14 Wheeler Heavy', '14', 'Tata', 'LPT 3723', 2019, '2026-08-15', '2026-08-15', '2026-07-20', '2026-10-31', '2027-01-15', NULL, 2200000.00, 42000.00, '2019-09-01', 60, 55, 1, '2026-07-01 12:44:44'),
(5, 'MH46GH7890', '10 Wheeler', '10', 'Eicher', 'Pro 6016', 2023, '2028-02-28', '2026-11-30', '2028-02-28', '2027-02-28', '2027-06-30', '2026-12-31', 2800000.00, 52000.00, '2023-03-01', 60, 16, 1, '2026-07-01 12:44:44'),
(6, 'MH12IJ2345', '14 Wheeler Heavy', '14', 'Bharat Benz', '3523R', 2022, '2027-07-31', '2026-07-31', '2027-07-31', '2027-01-15', '2027-03-31', NULL, 3200000.00, 61000.00, '2022-08-01', 60, 23, 1, '2026-07-01 12:44:44'),
(7, 'MH14KL6789', '6 Wheeler', '6', 'Tata', '1109', 2018, '2025-12-31', '2026-01-31', '2025-10-15', '2026-03-31', '2026-06-30', NULL, 0.00, 0.00, NULL, 0, 0, 1, '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `tyre_logs`
--

CREATE TABLE `tyre_logs` (
  `id` int(11) NOT NULL,
  `truck_id` int(11) NOT NULL,
  `position` varchar(20) DEFAULT NULL,
  `event_type` enum('new_fit','removal','rotation','repair') DEFAULT NULL,
  `event_date` date DEFAULT NULL,
  `odometer_reading` int(11) DEFAULT 0,
  `km_run` int(11) DEFAULT 0,
  `tyre_brand` varchar(100) DEFAULT NULL,
  `tyre_size` varchar(50) DEFAULT NULL,
  `purchase_cost` decimal(10,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tyre_logs`
--

INSERT INTO `tyre_logs` (`id`, `truck_id`, `position`, `event_type`, `event_date`, `odometer_reading`, `km_run`, `tyre_brand`, `tyre_size`, `purchase_cost`, `notes`, `created_at`) VALUES
(1, 1, 'T1', 'new_fit', '2026-01-15', 80000, 5000, 'MRF', '295/80 R22.5', 18000.00, 'New tyre front left', '2026-07-01 12:44:44'),
(2, 1, 'T2', 'new_fit', '2026-01-15', 80000, 5000, 'MRF', '295/80 R22.5', 18000.00, 'New tyre front right', '2026-07-01 12:44:44'),
(3, 1, 'T3', 'new_fit', '2025-06-10', 65000, 20000, 'CEAT', '295/80 R22.5', 16500.00, 'Rear axle left outer', '2026-07-01 12:44:44'),
(4, 1, 'SPARE', 'new_fit', '2025-06-10', 65000, 20000, 'Apollo', '295/80 R22.5', 15000.00, 'Spare tyre', '2026-07-01 12:44:44'),
(5, 2, 'T1', 'new_fit', '2025-08-20', 60000, 12000, 'Bridgestone', '295/80 R22.5', 19500.00, 'Front left new', '2026-07-01 12:44:44'),
(6, 2, 'T2', 'new_fit', '2025-08-20', 60000, 12000, 'Bridgestone', '295/80 R22.5', 19500.00, 'Front right new', '2026-07-01 12:44:44'),
(7, 3, 'T1', 'new_fit', '2026-02-01', 35000, 3000, 'MRF', '215/75 R17.5', 12000.00, 'Front left', '2026-07-01 12:44:44'),
(8, 3, 'T2', 'new_fit', '2026-02-01', 35000, 3000, 'MRF', '215/75 R17.5', 12000.00, 'Front right', '2026-07-01 12:44:44'),
(9, 4, 'T1', 'new_fit', '2025-10-10', 88000, 7500, 'CEAT', '295/80 R22.5', 17000.00, 'Replaced worn tyre', '2026-07-01 12:44:44'),
(10, 4, 'T3', 'rotation', '2026-05-15', 95500, 7500, 'Apollo', '295/80 R22.5', 0.00, 'Rotation during service', '2026-07-01 12:44:44');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','staff1','staff2') DEFAULT 'staff1',
  `display_name` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `display_name`, `is_active`, `created_at`) VALUES
(1, 'Admin', 'admin@mfc.com', '$2a$10$bBo/Ih6/osffB06wJdi9C.2MytDjg3xPjMzajudByy11v6Dp4Tpu.', 'admin', 'Admin', 1, '2026-07-01 12:44:44'),
(2, 'Rahul Sharma', 'staff1@mfc.com', '$2a$10$S.FfnRtuE17lCQYsSNSYNOngrqW1rfN.H2oeNLGdPOq7G0HLyibKS$2a$10$bBo/Ih6/osffB06wJdi9C.2MytDjg3xPjMzajudByy11v6Dp4Tpu.', 'staff1', 'Operations Staff', 1, '2026-07-01 12:44:44'),
(3, 'Vijay Patil', 'staff2@mfc.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi$2a$10$S.FfnRtuE17lCQYsSNSYNOngrqW1rfN.H2oeNLGdPOq7G0HLyibKS', 'staff2', 'Fleet & Maintenance Staff', 1, '2026-07-01 12:44:44');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `consignees`
--
ALTER TABLE `consignees`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `drivers`
--
ALTER TABLE `drivers`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `invoices`
--
ALTER TABLE `invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_number` (`invoice_number`);

--
-- Indexes for table `maintenance_logs`
--
ALTER TABLE `maintenance_logs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `owner_payments`
--
ALTER TABLE `owner_payments`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `trips`
--
ALTER TABLE `trips`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `trip_number` (`trip_number`);

--
-- Indexes for table `trip_expenses`
--
ALTER TABLE `trip_expenses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `trip_id` (`trip_id`);

--
-- Indexes for table `trucks`
--
ALTER TABLE `trucks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `truck_number` (`truck_number`);

--
-- Indexes for table `tyre_logs`
--
ALTER TABLE `tyre_logs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `consignees`
--
ALTER TABLE `consignees`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `drivers`
--
ALTER TABLE `drivers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `invoices`
--
ALTER TABLE `invoices`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `maintenance_logs`
--
ALTER TABLE `maintenance_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `owner_payments`
--
ALTER TABLE `owner_payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `settings`
--
ALTER TABLE `settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `trips`
--
ALTER TABLE `trips`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT for table `trip_expenses`
--
ALTER TABLE `trip_expenses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=27;

--
-- AUTO_INCREMENT for table `trucks`
--
ALTER TABLE `trucks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `tyre_logs`
--
ALTER TABLE `tyre_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `trip_expenses`
--
ALTER TABLE `trip_expenses`
  ADD CONSTRAINT `trip_expenses_ibfk_1` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
