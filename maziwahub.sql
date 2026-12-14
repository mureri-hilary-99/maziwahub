-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 14, 2026 at 04:02 PM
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
-- Database: `maziwahub`
--

-- --------------------------------------------------------

--
-- Table structure for table `centres`
--

CREATE TABLE `centres` (
  `CentreID` varchar(10) NOT NULL,
  `CentreName` varchar(50) NOT NULL,
  `Rate` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `centres`
--

INSERT INTO `centres` (`CentreID`, `CentreName`, `Rate`) VALUES
('C01', 'Kimilili', 52.00),
('C02', 'Chwele', 50.00);

-- --------------------------------------------------------

--
-- Table structure for table `deliveries`
--

CREATE TABLE `deliveries` (
  `DeliveryID` varchar(10) NOT NULL,
  `DeliveryDate` date NOT NULL,
  `FarmerNo` varchar(10) NOT NULL,
  `CentreID` varchar(10) NOT NULL,
  `Litres` int(11) NOT NULL CHECK (`Litres` > 0),
  `Amount` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `deliveries`
--

INSERT INTO `deliveries` (`DeliveryID`, `DeliveryDate`, `FarmerNo`, `CentreID`, `Litres`, `Amount`) VALUES
('D001', '2026-10-01', 'F012', 'C01', 25, 0.00),
('D002', '2026-10-01', 'F047', 'C01', 18, 0.00),
('D003', '2026-10-01', 'F012', 'C02', 10, 0.00),
('D004', '2026-10-02', 'F012', 'C01', 22, 0.00),
('D005', '2026-10-02', 'F088', 'C02', 30, 0.00);

-- --------------------------------------------------------

--
-- Table structure for table `farmers`
--

CREATE TABLE `farmers` (
  `FarmerNo` varchar(10) NOT NULL,
  `FarmerName` varchar(100) NOT NULL,
  `Phone` varchar(15) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `farmers`
--

INSERT INTO `farmers` (`FarmerNo`, `FarmerName`, `Phone`) VALUES
('F012', 'Wafula Simiyu', '0700999888'),
('F047', 'Naliaka Wekesa', '0700000222'),
('F088', 'Makokha Juma', '0700000333');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `centres`
--
ALTER TABLE `centres`
  ADD PRIMARY KEY (`CentreID`),
  ADD UNIQUE KEY `CentreName` (`CentreName`);

--
-- Indexes for table `deliveries`
--
ALTER TABLE `deliveries`
  ADD PRIMARY KEY (`DeliveryID`),
  ADD KEY `FarmerNo` (`FarmerNo`),
  ADD KEY `CentreID` (`CentreID`);

--
-- Indexes for table `farmers`
--
ALTER TABLE `farmers`
  ADD PRIMARY KEY (`FarmerNo`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `deliveries`
--
ALTER TABLE `deliveries`
  ADD CONSTRAINT `deliveries_ibfk_1` FOREIGN KEY (`FarmerNo`) REFERENCES `farmers` (`FarmerNo`),
  ADD CONSTRAINT `deliveries_ibfk_2` FOREIGN KEY (`CentreID`) REFERENCES `centres` (`CentreID`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
