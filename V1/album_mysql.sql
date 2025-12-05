/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19-11.8.3-MariaDB, for Linux (x86_64)
--
-- Host: localhost    Database: u308775109_album_db
-- ------------------------------------------------------
-- Server version	11.8.3-MariaDB-log

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;

--
-- Table structure for table `admin_audit_logs`
--

DROP TABLE IF EXISTS `admin_audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_audit_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint(20) DEFAULT NULL,
  `action` varchar(128) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_audit_logs`
--

/*!40000 ALTER TABLE `admin_audit_logs` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `admin_audit_logs` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_notes`
--

DROP TABLE IF EXISTS `admin_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_notes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `admin_id` varchar(64) NOT NULL,
  `note` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `admin_notes_user_idx` (`user_id`),
  CONSTRAINT `admin_notes_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_notes`
--

/*!40000 ALTER TABLE `admin_notes` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `admin_notes` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_permissions`
--

DROP TABLE IF EXISTS `admin_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_permissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `resource` varchar(128) NOT NULL,
  `action` varchar(32) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_permissions_resource_action_unique` (`resource`,`action`)
) ENGINE=InnoDB AUTO_INCREMENT=443 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_permissions`
--

/*!40000 ALTER TABLE `admin_permissions` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_permissions` VALUES
(1,'Dashboard','dashboard','view','High level KPIs and health of the business.','{\"path\":\"dashboard\",\"icon\":\"Home\",\"navOrder\":1}'),
(2,'User Management','users','view','Manage customer profiles and account states.','{\"path\":\"users\",\"icon\":\"Users\",\"navOrder\":2}'),
(3,'Orders','orders','view','Track, update, and prioritize orders in flight.','{\"path\":\"orders\",\"icon\":\"ShoppingCart\",\"navOrder\":3}'),
(4,'Payments','payments','view','Refunds, payouts, and reconciliation workflows.','{\"path\":\"payments\",\"icon\":\"DollarSign\",\"navOrder\":4}'),
(5,'Products','products','view','Catalog, pricing, and stock management.','{\"path\":\"products\",\"icon\":\"Package\",\"navOrder\":5}'),
(6,'Support Tickets','support','view','Assist users and keep SLAs on track.','{\"path\":\"support\",\"icon\":\"MessageSquare\",\"navOrder\":5}'),
(7,'User Activity','activity','view','Audit sessions, logins, and policy sensitive actions.','{\"path\":\"activity\",\"icon\":\"Activity\",\"navOrder\":6}'),
(8,'Marketing','marketing','view','Campaigns, coupons, and engagement flows.','{\"path\":\"marketing\",\"icon\":\"Megaphone\",\"navOrder\":7}'),
(9,'Reviews','reviews','view','Moderate community generated reviews.','{\"path\":\"reviews\",\"icon\":\"Star\",\"navOrder\":8}'),
(10,'CMS','cms','view','Static pages, banners, and editorial content.','{\"path\":\"cms\",\"icon\":\"FileText\",\"navOrder\":9}'),
(11,'Finance','finance','view','Revenue, COGS, and financial insights.','{\"path\":\"finance\",\"icon\":\"TrendingUp\",\"navOrder\":11}'),
(12,'Roles & Permissions','roles','view','Access control for administrator accounts.','{\"path\":\"roles\",\"icon\":\"Shield\",\"navOrder\":10}'),
(13,'Settings','settings','view','Platform configuration and experiments.','{\"path\":\"settings\",\"icon\":\"Settings\",\"navOrder\":11}');
/*!40000 ALTER TABLE `admin_permissions` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_role_permissions`
--

DROP TABLE IF EXISTS `admin_role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_role_permissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `role_id` bigint(20) unsigned NOT NULL,
  `permission_id` bigint(20) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_role_permission_unique` (`role_id`,`permission_id`),
  KEY `admin_role_permissions_permission_fk` (`permission_id`),
  CONSTRAINT `admin_role_permissions_permission_fk` FOREIGN KEY (`permission_id`) REFERENCES `admin_permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `admin_role_permissions_role_fk` FOREIGN KEY (`role_id`) REFERENCES `admin_roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=998 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_role_permissions`
--

/*!40000 ALTER TABLE `admin_role_permissions` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_role_permissions` VALUES
(1,1,1,'2025-11-24 10:54:50'),
(2,1,2,'2025-11-24 10:54:50'),
(3,1,3,'2025-11-24 10:54:51'),
(4,1,4,'2025-11-24 10:54:51'),
(5,1,5,'2025-11-24 10:54:51'),
(6,1,6,'2025-11-24 10:54:52'),
(7,1,7,'2025-11-24 10:54:52'),
(8,1,8,'2025-11-24 10:54:52'),
(9,1,9,'2025-11-24 10:54:53'),
(10,1,10,'2025-11-24 10:54:53'),
(11,1,11,'2025-11-24 10:54:53'),
(12,1,12,'2025-11-24 10:54:54'),
(13,1,13,'2025-11-24 10:54:54'),
(14,2,1,'2025-11-24 10:54:54'),
(15,2,2,'2025-11-24 10:54:55'),
(16,2,3,'2025-11-24 10:54:55'),
(17,2,4,'2025-11-24 10:54:55'),
(18,2,5,'2025-11-24 10:54:56'),
(19,2,6,'2025-11-24 10:54:56'),
(20,2,7,'2025-11-24 10:54:56'),
(21,2,8,'2025-11-24 10:54:56'),
(22,2,9,'2025-11-24 10:54:57'),
(23,2,10,'2025-11-24 10:54:57'),
(24,3,1,'2025-11-24 10:54:57'),
(25,3,2,'2025-11-24 10:54:58'),
(26,3,6,'2025-11-24 10:54:58'),
(27,3,7,'2025-11-24 10:54:58'),
(28,3,3,'2025-11-24 10:54:59'),
(29,4,1,'2025-11-24 10:54:59'),
(30,4,3,'2025-11-24 10:54:59'),
(31,4,4,'2025-11-24 10:55:00'),
(32,4,11,'2025-11-24 10:55:00');
/*!40000 ALTER TABLE `admin_role_permissions` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_roles`
--

DROP TABLE IF EXISTS `admin_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_system_role` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=128 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_roles`
--

/*!40000 ALTER TABLE `admin_roles` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_roles` VALUES
(1,'SuperAdmin','Full access to every module and permission.',1,'2025-11-24 10:54:48'),
(2,'Manager','Operational owner for day-to-day business metrics.',1,'2025-11-24 10:54:49'),
(3,'Support','Customer experience specialists handling communication.',1,'2025-11-24 10:54:49'),
(4,'Finance','Finance & compliance view over money flows.',1,'2025-11-24 10:54:49');
/*!40000 ALTER TABLE `admin_roles` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_sessions`
--

DROP TABLE IF EXISTS `admin_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_sessions` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint(20) DEFAULT NULL,
  `token` char(96) NOT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `expires_at` timestamp NOT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `device` varchar(255) DEFAULT NULL,
  `ip_address` varchar(64) DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `last_active` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `token` (`token`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_sessions`
--

/*!40000 ALTER TABLE `admin_sessions` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_sessions` VALUES
(1,1,'50e0cc8dab2445bb84b86a3bec7ed677130c2c38e4cdfed166abb48639fd5320ab2d51ff540509aa08c63a5503a76072','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-24 11:06:34','2025-11-24 23:06:30',NULL,NULL,NULL,NULL,NULL,NULL),
(2,1,'18f41dfa274c39ac4e7043045984cc09a53f019b631ef230b1036b8f00f5e95bec73e586a7be13d683bce915b76c9572','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-26 04:21:47','2025-11-26 16:21:45','2025-11-26 04:32:38',NULL,NULL,NULL,NULL,NULL),
(3,1,'9f9ea45ca53c21e50b657b61372a9685259f42e48aa07fd22c5b58c2e12b5b17b91b0eb2b7c74e11caa133ab7410eaa6','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-26 04:33:19','2025-11-26 16:33:17',NULL,NULL,NULL,NULL,NULL,NULL),
(4,1,'f9e86f36ebf5f4944a575119863234585393880778c3b6fc0122cf902fab157d31dd494a7003f032a8b2cbea83f68d0b','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-26 13:04:39','2025-11-27 01:04:38',NULL,NULL,NULL,NULL,NULL,NULL),
(5,3,'257c3356700511b14e3913e5dce8f55b5243120311dbe4df104e84914c2d2de4f51f5dc9e120e93653aeab5891c75850','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-28 20:45:09','2025-11-29 08:45:07','2025-11-28 20:45:49',NULL,NULL,NULL,NULL,NULL),
(6,1,'da3f2d10bcb5158c2e4e44dd5d7db6f0ebcf08922114745d0a2dbb6b3e136b1dd96fbc7ead05bb55417528831cd886e0','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-28 21:11:04','2025-11-29 09:11:02','2025-11-28 21:42:42',NULL,NULL,NULL,NULL,NULL),
(7,2,'362494ae157925fb323c7030fb7dc608c943884c148cd5c1730e7aadb4ed83a2a5b84b05159c5bb5823e72bcadbd9b8a','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-11-28 21:46:22','2025-11-29 09:46:20','2025-11-28 21:49:50',NULL,NULL,NULL,NULL,NULL),
(8,1,'c6bd31c21c409b6d055bae4f884329dbe65b21300a08d88e8569aeb93c9ebe9a20ea7e13bd8508732f580668e0e0d25b','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-12-01 06:44:39','2025-12-01 18:44:35','2025-12-01 13:23:30',NULL,NULL,NULL,NULL,NULL),
(9,1,'86da174d539e913a7d949e69e402c72c953fe227d8f2a34f5c5a41153287eccb8fd2fc9b37d46c18dcdc0b64214efc7f','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-12-02 04:42:49','2025-12-02 16:42:48','2025-12-02 04:49:30',NULL,NULL,NULL,NULL,NULL),
(10,1,'c408c419282a622907f27ce07d559b37f01d62c5b53624c450b63f9be053ab94a503d794decbe09e5bfa59c2dfa06cb3','{\"ip\":\"::1\",\"userAgent\":\"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36\"}','2025-12-02 04:49:39','2025-12-02 16:49:38',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `admin_sessions` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_user_roles`
--

DROP TABLE IF EXISTS `admin_user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_user_roles` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `admin_user_id` bigint(20) unsigned NOT NULL,
  `role_id` bigint(20) unsigned NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `admin_user_role_unique` (`admin_user_id`,`role_id`),
  KEY `admin_user_roles_role_fk` (`role_id`),
  CONSTRAINT `admin_user_roles_role_fk` FOREIGN KEY (`role_id`) REFERENCES `admin_roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `admin_user_roles_user_fk` FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=120 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_user_roles`
--

/*!40000 ALTER TABLE `admin_user_roles` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_user_roles` VALUES
(1,1,1,'2025-11-24 10:55:01'),
(2,2,2,'2025-11-24 10:55:02'),
(3,3,3,'2025-11-24 10:55:03');
/*!40000 ALTER TABLE `admin_user_roles` ENABLE KEYS */;
commit;

--
-- Table structure for table `admin_users`
--

DROP TABLE IF EXISTS `admin_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_users` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `password_hash` text DEFAULT NULL,
  `password_salt` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_users`
--

/*!40000 ALTER TABLE `admin_users` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `admin_users` VALUES
(1,'Stories For You','superadmin@sfy.com',1,'2025-12-02 04:49:38','2025-11-24 10:55:01','7d24c2e5c8858eb7b131e0f72bd98901b73ed88f233c0d0d8ba5233de425ef99b27235907eadce8f0df86e8ac13bcf5a3190ca9237979ff77ea76c1b6c12c5ab','02fb4dbf47f9afecd58d541efe0500f4'),
(2,'RIA Patel','manager@sfy.com',1,'2025-11-28 21:46:21','2025-11-24 10:55:02','70b6d8aa1e2b6e319c05862ffbb99984324a7801e433ba2d15ed646fdf1d79a85345413de3e4895a0113fb31f1f64309bb4eac809fc6d237111e4e11c343e7fb','44501414877de6e68bd2de35965441ba'),
(3,'SAM','support@sfy.com',1,'2025-11-28 20:45:08','2025-11-24 10:55:03','13b5d384dac85cd6515ecf898fabe7fd9d06d05ea9d4cbf0f3a7bc5d12b9b2ed9ecd6db736c0773fd97a55dbab17aa8067011aad5ca783a8ba1c678c7b29c1b3','b6586e24b3e7f3e4a0acd6fb7d4bf795');
/*!40000 ALTER TABLE `admin_users` ENABLE KEYS */;
commit;

--
-- Table structure for table `album_autosaves`
--

DROP TABLE IF EXISTS `album_autosaves`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `album_autosaves` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `album_id` int(10) unsigned NOT NULL,
  `page_number` int(11) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`payload`)),
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_autosave` (`album_id`,`page_number`),
  CONSTRAINT `album_autosaves_ibfk_1` FOREIGN KEY (`album_id`) REFERENCES `albums` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `album_autosaves`
--

/*!40000 ALTER TABLE `album_autosaves` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `album_autosaves` ENABLE KEYS */;
commit;

--
-- Table structure for table `album_pages`
--

DROP TABLE IF EXISTS `album_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `album_pages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `album_id` int(10) unsigned NOT NULL,
  `page_number` int(11) NOT NULL,
  `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`content`)),
  `autosave_payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`autosave_payload`)),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_page` (`album_id`,`page_number`),
  CONSTRAINT `album_pages_ibfk_1` FOREIGN KEY (`album_id`) REFERENCES `albums` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `album_pages`
--

/*!40000 ALTER TABLE `album_pages` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `album_pages` ENABLE KEYS */;
commit;

--
-- Table structure for table `albums`
--

DROP TABLE IF EXISTS `albums`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `albums` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `status` enum('draft','submitted','archived') DEFAULT 'draft',
  `current_step` int(11) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `albums_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `albums`
--

/*!40000 ALTER TABLE `albums` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `albums` ENABLE KEYS */;
commit;

--
-- Table structure for table `analytics_integrations`
--

DROP TABLE IF EXISTS `analytics_integrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `analytics_integrations` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `provider` varchar(64) DEFAULT NULL,
  `identifier` varchar(128) DEFAULT NULL,
  `enabled` tinyint(1) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `analytics_integrations`
--

/*!40000 ALTER TABLE `analytics_integrations` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `analytics_integrations` ENABLE KEYS */;
commit;

--
-- Table structure for table `analytics_preferences`
--

DROP TABLE IF EXISTS `analytics_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `analytics_preferences` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `retention_months` int(11) DEFAULT NULL,
  `dashboards` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`dashboards`)),
  `session_recording` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `analytics_preferences`
--

/*!40000 ALTER TABLE `analytics_preferences` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `analytics_preferences` ENABLE KEYS */;
commit;

--
-- Table structure for table `api_clients`
--

DROP TABLE IF EXISTS `api_clients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `api_clients` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `client_id` varchar(64) DEFAULT NULL,
  `client_secret` text DEFAULT NULL,
  `scopes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`scopes`)),
  `status` varchar(16) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_clients`
--

/*!40000 ALTER TABLE `api_clients` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `api_clients` ENABLE KEYS */;
commit;

--
-- Table structure for table `attribute_templates`
--

DROP TABLE IF EXISTS `attribute_templates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `attribute_templates` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `template_name` varchar(128) DEFAULT NULL,
  `fields` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`fields`)),
  `is_default` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attribute_templates`
--

/*!40000 ALTER TABLE `attribute_templates` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `attribute_templates` ENABLE KEYS */;
commit;

--
-- Table structure for table `backup_jobs`
--

DROP TABLE IF EXISTS `backup_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `backup_jobs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `run_at` timestamp NULL DEFAULT NULL,
  `status` varchar(32) DEFAULT NULL,
  `size_mb` decimal(10,2) DEFAULT NULL,
  `storage_path` text DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `backup_jobs`
--

/*!40000 ALTER TABLE `backup_jobs` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `backup_jobs` ENABLE KEYS */;
commit;

--
-- Table structure for table `backup_settings`
--

DROP TABLE IF EXISTS `backup_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `backup_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `schedule` varchar(32) DEFAULT NULL,
  `backup_time` varchar(16) DEFAULT NULL,
  `storage_provider` varchar(32) DEFAULT NULL,
  `storage_bucket` varchar(255) DEFAULT NULL,
  `retention_days` int(11) DEFAULT NULL,
  `auto_verify` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `backup_settings`
--

/*!40000 ALTER TABLE `backup_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `backup_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `banners`
--

DROP TABLE IF EXISTS `banners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `banners` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `image_url` text NOT NULL,
  `link_url` text DEFAULT NULL,
  `display_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `banners`
--

/*!40000 ALTER TABLE `banners` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `banners` ENABLE KEYS */;
commit;

--
-- Table structure for table `blog_posts`
--

DROP TABLE IF EXISTS `blog_posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `blog_posts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `content` longtext NOT NULL,
  `author_id` bigint(20) unsigned DEFAULT NULL,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `blog_posts`
--

/*!40000 ALTER TABLE `blog_posts` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `blog_posts` ENABLE KEYS */;
commit;

--
-- Table structure for table `campaigns`
--

DROP TABLE IF EXISTS `campaigns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `campaigns` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `type` enum('email','sms','push','social') NOT NULL DEFAULT 'email',
  `status` enum('draft','scheduled','running','completed') NOT NULL DEFAULT 'draft',
  `audience_size` int(10) unsigned NOT NULL DEFAULT 0,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `campaigns`
--

/*!40000 ALTER TABLE `campaigns` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `campaigns` ENABLE KEYS */;
commit;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(128) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
commit;

--
-- Table structure for table `cms_blocks`
--

DROP TABLE IF EXISTS `cms_blocks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cms_blocks` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `block_type` varchar(64) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`content`)),
  `sort_order` int(11) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cms_blocks`
--

/*!40000 ALTER TABLE `cms_blocks` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `cms_blocks` ENABLE KEYS */;
commit;

--
-- Table structure for table `cms_pages`
--

DROP TABLE IF EXISTS `cms_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cms_pages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(128) NOT NULL,
  `body` longtext NOT NULL,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cms_pages`
--

/*!40000 ALTER TABLE `cms_pages` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `cms_pages` ENABLE KEYS */;
commit;

--
-- Table structure for table `contact_messages`
--

DROP TABLE IF EXISTS `contact_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `contact_messages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(64) DEFAULT NULL,
  `subject` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `source` varchar(64) NOT NULL DEFAULT 'contact_page',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_messages`
--

/*!40000 ALTER TABLE `contact_messages` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `contact_messages` VALUES
(1,'Ankit Kumar','Ankitbrmn007@gmail.com','9718991742','test','kjasdgfbsnsad','contact_page','2025-12-02 13:00:51');
/*!40000 ALTER TABLE `contact_messages` ENABLE KEYS */;
commit;

--
-- Table structure for table `coupons`
--

DROP TABLE IF EXISTS `coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupons` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(32) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `discount_type` enum('amount','percentage') NOT NULL DEFAULT 'amount',
  `discount_value` decimal(10,2) NOT NULL DEFAULT 0.00,
  `status` enum('active','expired','scheduled') NOT NULL DEFAULT 'active',
  `valid_from` date DEFAULT NULL,
  `valid_to` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupons`
--

/*!40000 ALTER TABLE `coupons` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `coupons` ENABLE KEYS */;
commit;

--
-- Table structure for table `delivery_slots`
--

DROP TABLE IF EXISTS `delivery_slots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_slots` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `day_of_week` varchar(16) DEFAULT NULL,
  `start_time` varchar(16) DEFAULT NULL,
  `end_time` varchar(16) DEFAULT NULL,
  `max_orders` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_slots`
--

/*!40000 ALTER TABLE `delivery_slots` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `delivery_slots` ENABLE KEYS */;
commit;

--
-- Table structure for table `email_otps`
--

DROP TABLE IF EXISTS `email_otps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `email_otps` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `otp_hash` varchar(128) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_otps`
--

/*!40000 ALTER TABLE `email_otps` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `email_otps` VALUES
(9,'ankitbrmn007@gmail.com','1573d6b319c8c20147e4f2296239d499056210fd5717d5a041be229b81f0dddf','2025-11-17 11:32:52',0,'2025-11-17 11:27:59');
/*!40000 ALTER TABLE `email_otps` ENABLE KEYS */;
commit;

--
-- Table structure for table `general_settings`
--

DROP TABLE IF EXISTS `general_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `general_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `website_name` varchar(255) DEFAULT NULL,
  `logo_url` text DEFAULT NULL,
  `favicon_url` text DEFAULT NULL,
  `contact_email` varchar(255) DEFAULT NULL,
  `contact_phone` varchar(32) DEFAULT NULL,
  `default_currency` char(3) DEFAULT NULL,
  `default_timezone` varchar(64) DEFAULT NULL,
  `maintenance_mode` tinyint(1) DEFAULT NULL,
  `theme_mode` varchar(16) DEFAULT NULL,
  `languages` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`languages`)),
  `primary_language` varchar(8) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `general_settings`
--

/*!40000 ALTER TABLE `general_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `general_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `inventory`
--

DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory` (
  `product_id` bigint(20) unsigned NOT NULL,
  `stock_quantity` int(11) NOT NULL DEFAULT 0,
  `low_stock_threshold` int(11) NOT NULL DEFAULT 10,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`product_id`),
  CONSTRAINT `inventory_product_fk` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory`
--

/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
commit;

--
-- Table structure for table `notification_channels`
--

DROP TABLE IF EXISTS `notification_channels`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_channels` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `channel` varchar(16) DEFAULT NULL,
  `provider` varchar(64) DEFAULT NULL,
  `credentials` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`credentials`)),
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_channels`
--

/*!40000 ALTER TABLE `notification_channels` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `notification_channels` ENABLE KEYS */;
commit;

--
-- Table structure for table `notification_events`
--

DROP TABLE IF EXISTS `notification_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `event_code` varchar(64) DEFAULT NULL,
  `channels` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`channels`)),
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_events`
--

/*!40000 ALTER TABLE `notification_events` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `notification_events` ENABLE KEYS */;
commit;

--
-- Table structure for table `occasion_faqs`
--

DROP TABLE IF EXISTS `occasion_faqs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `occasion_faqs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `occasion_id` bigint(20) unsigned NOT NULL,
  `question` text NOT NULL,
  `answer` text NOT NULL,
  `display_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `occasion_faqs_idx` (`occasion_id`),
  CONSTRAINT `occasion_faqs_fk` FOREIGN KEY (`occasion_id`) REFERENCES `occasion_pages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `occasion_faqs`
--

/*!40000 ALTER TABLE `occasion_faqs` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `occasion_faqs` VALUES
(13,1,'Can I add personal notes or birthday wishes inside the book/album?','Yes, you can add captions, titles, or heartfelt messages on any page.',0,'2025-11-24 05:09:59'),
(14,1,'Can I create a birthday book/album for any age?','Absolutely! From a child’s first birthday to milestone 50ths or beyond, our products fit every celebration.',1,'2025-11-24 05:09:59'),
(15,1,'How long does delivery take?','On average, 7–10 business days after design confirmation.',2,'2025-11-24 05:09:59'),
(16,1,'What makes these different from regular photo books?','Our storybooks combine photos with personalized captions and notes, turning memories into a heartfelt narrative rather than just a collection of pictures.',3,'2025-11-24 05:10:00'),
(25,2,'Can I personalize the book or album with my own photos and messages?','Absolutely! Every Stories for You creation is 100% customizable with your photos, words and personal touches.',0,'2025-11-24 05:42:30'),
(26,2,'What makes your books and albums special for anniversaries?','They’re designed to celebrate milestones and emotions, turning your journey together into a heartfelt keepsake.',1,'2025-11-24 05:42:31'),
(27,2,'How durable are your products?','Our books and albums are built to last with premium hard covers, spill-proof pages, ultra 4K HD print and vibrant colors with sharp details that stay beautiful for years.',2,'2025-11-24 05:42:31'),
(28,2,'How long does it take to receive my order?','On average, it takes 7–10 business days after design approval for your keepsake to arrive safely at your doorstep.',3,'2025-11-24 05:42:31'),
(29,3,'Can I upload both photos and messages?','Absolutely—add your wedding photos, vows, quotes, or captions to personalize every page.',0,'2025-11-24 05:52:13'),
(30,3,'How long until I receive it?','Typically, 7–10 business days after design approval, depending on your location.',1,'2025-11-24 05:52:14'),
(31,3,'What makes your books and albums special for anniversaries?','They’re designed to celebrate milestones and emotions, turning your journey together into a heartfelt keepsake.',2,'2025-11-24 05:52:14'),
(32,3,'How durable are your products?','Our books and albums are built to last with premium hard covers, spill-proof pages, ultra 4K HD print, and vibrant colors with sharp details that stay beautiful for years.',3,'2025-11-24 05:52:14');
/*!40000 ALTER TABLE `occasion_faqs` ENABLE KEYS */;
commit;

--
-- Table structure for table `occasion_gallery_images`
--

DROP TABLE IF EXISTS `occasion_gallery_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `occasion_gallery_images` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `occasion_id` bigint(20) unsigned NOT NULL,
  `image_url` text NOT NULL,
  `display_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `occasion_gallery_idx` (`occasion_id`),
  CONSTRAINT `occasion_gallery_fk` FOREIGN KEY (`occasion_id`) REFERENCES `occasion_pages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `occasion_gallery_images`
--

/*!40000 ALTER TABLE `occasion_gallery_images` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `occasion_gallery_images` VALUES
(13,1,'/cms/occasions/assets/4f46eb80457964b4057645a064944ae4-1763960986148.png',0,'2025-11-24 05:09:57'),
(14,1,'/cms/occasions/assets/9f3c73329d48e32aba980a5460491deb-1763960986166.png',1,'2025-11-24 05:09:58'),
(15,1,'/cms/occasions/assets/83ac9c678d1d4e5ed726a659e5792138-1763960986184.png',2,'2025-11-24 05:09:58'),
(16,1,'/cms/occasions/assets/204b10a58d6457b0bd50e58dfe5fc33f-1763960986201.png',3,'2025-11-24 05:09:58'),
(17,2,'/cms/occasions/assets/1-1763962936280.webp',0,'2025-11-24 05:42:29'),
(18,2,'/cms/occasions/assets/8fd8f307277e0ac01d7a7f9eaef6d6dd-1763962936289.webp',1,'2025-11-24 05:42:30'),
(19,2,'/cms/occasions/assets/8795a368206d5a70a419261e43abc55e-1763962936296.webp',2,'2025-11-24 05:42:30'),
(20,3,'/cms/occasions/assets/2c119bc02b8a977372423fd9719d027b-1763963521462.png',0,'2025-11-24 05:52:12'),
(21,3,'/cms/occasions/assets/8e3092239edd858fba7a5473e8d668bb-1763963521481.png',1,'2025-11-24 05:52:12'),
(22,3,'/cms/occasions/assets/369aac708f6fc43447ff8b542c99a6fe-1763963521506.png',2,'2025-11-24 05:52:13'),
(23,3,'/cms/occasions/assets/c46e9390afa11b08b71856a22ad6fb85-1763963521527.png',3,'2025-11-24 05:52:13');
/*!40000 ALTER TABLE `occasion_gallery_images` ENABLE KEYS */;
commit;

--
-- Table structure for table `occasion_pages`
--

DROP TABLE IF EXISTS `occasion_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `occasion_pages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(160) NOT NULL,
  `banner_heading` varchar(255) NOT NULL,
  `banner_content` text NOT NULL,
  `banner_image_url` text NOT NULL,
  `about_heading` varchar(255) NOT NULL,
  `about_content` longtext NOT NULL,
  `meta_title` varchar(255) DEFAULT NULL,
  `primary_cta_label` varchar(128) NOT NULL DEFAULT 'Design Your Book',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `occasion_pages`
--

/*!40000 ALTER TABLE `occasion_pages` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `occasion_pages` VALUES
(1,'Birthday','birthday','Celebrate Life, One Birthday at a Time','Birthdays are milestones filled with love, laughter and memories. Create a personalized book or album that makes their special day unforgettable.','/cms/occasions/assets/birthday-1757328483-1763711023159.jpg','Because Every Birthday Tells a Story','A birthday is more than just candles and cake—it’s about the people, the memories, and the little moments that make life extraordinary. With Stories for You, you can create personalized storybooks and photo albums that capture everything you cherish. Whether it’s your child’s first birthday, a friend’s surprise party or a milestone celebration, we help you turn those moments into keepsakes that last a lifetime.',NULL,'Design Your Book','2025-11-21 06:20:38','2025-11-21 07:44:53'),
(2,'Anniversary','anniversary','Celebrate Love, Cherish Every Moment','In just a few simple steps, bring your love story to life. Create a keepsake you’ll treasure for a lifetime.','/cms/occasions/assets/anniversary-1756962576-1763961159112.webp','Celebrate Love, Cherish Every Moment','Anniversaries deserve to be remembered beyond fleeting gestures. That’s why each personalized storybook and photo album captures the laughter, milestones, and everyday moments that make your love special. Every page becomes a chapter you can revisit, a living memory to hold close.',NULL,'Design Your Book','2025-11-24 05:16:20','2025-11-24 05:16:20'),
(3,'Wedding','wedding','Everlasting Vows, Endless Memories','A wedding is just the beginning of your story—let Stories for You help you preserve it beautifully, page by page.','/cms/occasions/assets/wedding-1757328119-11zon-1763962640105.png','Crafted with Love, Celebrating Your Union','Your wedding day is a mosaic of moments—big, small, and everything in between. We transform wedding moments into beautifully designed storybooks and albums that capture your emotions, laughter, and love.',NULL,'Design Your Book','2025-11-24 05:41:07','2025-11-24 05:41:07');
/*!40000 ALTER TABLE `occasion_pages` ENABLE KEYS */;
commit;

--
-- Table structure for table `occasion_questionnaire_submissions`
--

DROP TABLE IF EXISTS `occasion_questionnaire_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `occasion_questionnaire_submissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned DEFAULT NULL,
  `occasion` varchar(64) NOT NULL,
  `answers` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`answers`)),
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `occasion_questionnaire_user_idx` (`user_id`),
  KEY `occasion_questionnaire_created_idx` (`created_at`),
  CONSTRAINT `occasion_questionnaire_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `occasion_questionnaire_submissions`
--

/*!40000 ALTER TABLE `occasion_questionnaire_submissions` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `occasion_questionnaire_submissions` ENABLE KEYS */;
commit;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `product_id` bigint(20) unsigned DEFAULT NULL,
  `product_name` varchar(255) NOT NULL,
  `quantity` int(10) unsigned NOT NULL DEFAULT 1,
  `price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `order_items_order_idx` (`order_id`),
  CONSTRAINT `order_items_order_fk` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
commit;

--
-- Table structure for table `order_settings`
--

DROP TABLE IF EXISTS `order_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `auto_cancel_hours` int(11) DEFAULT NULL,
  `invoice_prefix` varchar(16) DEFAULT NULL,
  `return_window_days` int(11) DEFAULT NULL,
  `fraud_check_threshold` decimal(10,2) DEFAULT NULL,
  `require_signature` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_settings`
--

/*!40000 ALTER TABLE `order_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `order_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `order_status_history`
--

DROP TABLE IF EXISTS `order_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_status_history` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `status` varchar(32) NOT NULL,
  `notes` text DEFAULT NULL,
  `changed_by` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `order_history_order_idx` (`order_id`),
  CONSTRAINT `order_history_order_fk` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_status_history`
--

/*!40000 ALTER TABLE `order_status_history` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `order_status_history` VALUES
(1,3,'cancelled',NULL,NULL,'2025-11-19 05:10:48'),
(2,2,'shipped',NULL,NULL,'2025-11-19 05:10:52'),
(3,1,'cancelled',NULL,NULL,'2025-11-19 05:10:57'),
(4,2,'delivered',NULL,NULL,'2025-11-24 09:57:40');
/*!40000 ALTER TABLE `order_status_history` ENABLE KEYS */;
commit;

--
-- Table structure for table `order_workflows`
--

DROP TABLE IF EXISTS `order_workflows`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_workflows` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `workflow_name` varchar(128) DEFAULT NULL,
  `definition` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`definition`)),
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_workflows`
--

/*!40000 ALTER TABLE `order_workflows` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `order_workflows` ENABLE KEYS */;
commit;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `order_number` varchar(64) NOT NULL,
  `status` enum('pending','processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  `total_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `currency` varchar(8) NOT NULL DEFAULT 'INR',
  `items_json` longtext DEFAULT NULL,
  `shipping_address` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_number` (`order_number`),
  KEY `orders_user_idx` (`user_id`),
  KEY `idx_orders_status_created` (`status`,`created_at`),
  KEY `idx_orders_user` (`user_id`),
  CONSTRAINT `orders_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `orders` VALUES
(1,1,'order_RfX3OiwsoG7pOt','cancelled',3582.88,'INR','{\"cartItems\":[{\"id\":\"front-cover\",\"title\":\"dsdsfsdf\",\"subtitle\":\"Medium Photobook\",\"color\":\"#0f3b2c\",\"size\":\"30 Pages\",\"format\":\"Square\",\"price\":3199,\"compareAtPrice\":1999,\"quantity\":1,\"image\":\"blob:http://localhost:5173/412bf847-3141-4ea9-b334-9e74bbeff9af\",\"personalization\":\"Custom\"}],\"builderState\":{\"zoom\":1,\"activePageId\":\"front-cover\",\"pages\":[{\"id\":\"back-cover\",\"name\":\"Back Cover\",\"layoutId\":\"single\",\"background\":\"#0f3b2c\",\"text\":\"\",\"slots\":[{\"id\":\"back-cover-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"front-cover\",\"name\":\"Front Cover\",\"layoutId\":\"single\",\"background\":\"#0f3b2c\",\"text\":\"dsdsfsdf | dsff\",\"slots\":[{\"id\":\"front-cover-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-1\",\"name\":\"Page 1\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-1-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-2\",\"name\":\"Page 2\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-2-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-3\",\"name\":\"Page 3\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-3-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-4\",\"name\":\"Page 4\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-4-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-5\",\"name\":\"Page 5\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-5-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-6\",\"name\":\"Page 6\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-6-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-7\",\"name\":\"Page 7\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-7-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-8\",\"name\":\"Page 8\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-8-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-9\",\"name\":\"Page 9\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-9-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-10\",\"name\":\"Page 10\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-10-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-11\",\"name\":\"Page 11\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-11-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-12\",\"name\":\"Page 12\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-12-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-13\",\"name\":\"Page 13\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-13-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-14\",\"name\":\"Page 14\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-14-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-15\",\"name\":\"Page 15\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-15-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-16\",\"name\":\"Page 16\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-16-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-17\",\"name\":\"Page 17\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-17-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-18\",\"name\":\"Page 18\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-18-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-19\",\"name\":\"Page 19\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-19-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-20\",\"name\":\"Page 20\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-20-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-21\",\"name\":\"Page 21\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-21-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-22\",\"name\":\"Page 22\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-22-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-23\",\"name\":\"Page 23\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-23-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-24\",\"name\":\"Page 24\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-24-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-25\",\"name\":\"Page 25\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-25-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-26\",\"name\":\"Page 26\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-26-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-27\",\"name\":\"Page 27\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-27-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-28\",\"name\":\"Page 28\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-28-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]}]},\"coverInfo\":{\"coverPhoto\":\"blob:http://localhost:5173/412bf847-3141-4ea9-b334-9e74bbeff9af\",\"coverPhotoName\":\"5b0AAZCOup4lpBkOAjiV0Bs2Q.jpg\",\"albumTitle\":\"dsdsfsdf\",\"albumSubtitle\":\"dsff\",\"coverColor\":\"#0f3b2c\",\"selectedFont\":{\"label\":\"Breeze\",\"fontFamily\":\"\'Twister\', cursive\"},\"specialNotes\":\"\",\"selectedPages\":\"30 Pages\"},\"discountValue\":0}','NA, ads, NA, Haryana, 122001','{\"paymentProvider\":\"razorpay\",\"paymentId\":\"pay_RfX3c8EESGKBFK\",\"paymentOrderId\":\"order_RfX3OiwsoG7pOt\",\"customerName\":\"Ankit Kumar\",\"discountValue\":0}','2025-11-14 07:08:36','2025-11-19 05:10:56'),
(2,1,'order_RfcJzAYX6ftdly','delivered',1902.88,'INR','{\"cartItems\":[{\"id\":\"page-1\",\"title\":\"sadsa\",\"subtitle\":\"Medium Photobook\",\"color\":\"#f5c150\",\"size\":\"20 Pages\",\"format\":\"Square\",\"price\":1699,\"compareAtPrice\":1999,\"quantity\":1,\"image\":\"blob:http://localhost:5173/1fd30f38-3a8a-4e77-9693-6c97493f5ca1\",\"personalization\":\"Personalised\"}],\"builderState\":{\"zoom\":1,\"activePageId\":\"page-1\",\"pages\":[{\"id\":\"back-cover\",\"name\":\"Back Cover\",\"layoutId\":\"single\",\"background\":\"#f5c150\",\"text\":\"\",\"slots\":[{\"id\":\"back-cover-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"front-cover\",\"name\":\"Front Cover\",\"layoutId\":\"single\",\"background\":\"#f5c150\",\"text\":\"sadsa | sddsa\",\"slots\":[{\"id\":\"front-cover-slot-1\",\"imageId\":null,\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-1\",\"name\":\"Page 1\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-1-slot-1\",\"imageId\":\"6c3AAZCOuqC2c9--653WFBSkA - Copy-square.jpg-52009-1763122539109-4e089f2b1e5258\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-2\",\"name\":\"Page 2\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-2-slot-1\",\"imageId\":\"6c3AAZCOuqC2c9--653WFBSkA-square.jpg-52009-1763122539120-8b976d35933758\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-3\",\"name\":\"Page 3\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-3-slot-1\",\"imageId\":\"6f4AAZCdSac18Du5PdGpafJnA - Copy (2)-square.jpg-68127-1763122539130-5a9fb33e004798\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-4\",\"name\":\"Page 4\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-4-slot-1\",\"imageId\":\"6f4AAZCdSac18Du5PdGpafJnA - Copy (5)-square.jpg-68127-1763122539138-b2161ec63d50b8\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-5\",\"name\":\"Page 5\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-5-slot-1\",\"imageId\":\"6f4AAZCdSac18Du5PdGpafJnA-square.jpg-68127-1763122539149-0f3235cf77d8b8\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-6\",\"name\":\"Page 6\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-6-slot-1\",\"imageId\":\"108AAZCOuqK8elR5-sTTfOEOw - Copy (2)-square.jpg-63784-1763122539162-3a2cd10e114928\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-7\",\"name\":\"Page 7\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-7-slot-1\",\"imageId\":\"112AAZCdSflsNuwYXSroXMmAQ-square.jpg-60769-1763122539171-73213c8c7f8598\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-8\",\"name\":\"Page 8\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-8-slot-1\",\"imageId\":\"112AAZCdSflsNuwYXSroXMmAQ - Copy (3)-square.jpg-60769-1763122539181-288a8ec30e8fb\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-9\",\"name\":\"Page 9\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-9-slot-1\",\"imageId\":\"112AAZCdSflsNuwYXSroXMmAQ - Copy (5)-square.jpg-60769-1763122539190-e789af784461d\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-10\",\"name\":\"Page 10\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-10-slot-1\",\"imageId\":\"112AAZCdSflsNuwYXSroXMmAQ - Copy-square.jpg-60769-1763122539213-c1b8041d768438\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-11\",\"name\":\"Page 11\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-11-slot-1\",\"imageId\":\"31fAAZCdRpghbkOKcPqqavQRw-square.jpg-73391-1763122539222-8a6c5958bbc228\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-12\",\"name\":\"Page 12\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-12-slot-1\",\"imageId\":\"112AAZCdSflsNuwYXSroXMmAQ - Copy (4)-square.jpg-60769-1763122539234-b00b33f7be96f\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-13\",\"name\":\"Page 13\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-13-slot-1\",\"imageId\":\"108AAZCOuqK8elR5-sTTfOEOw - Copy (3)-square.jpg-63784-1763122539248-fd3d578eb44078\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-14\",\"name\":\"Page 14\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-14-slot-1\",\"imageId\":\"31fAAZCdSfky5yrw1fyoJTtNA-square.jpg-90826-1763122539261-559cb43155edd8\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-15\",\"name\":\"Page 15\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-15-slot-1\",\"imageId\":\"31fAAZCdSfky5yrw1fyoJTtNA - Copy (2)-square.jpg-90826-1763122539271-3429493911fd8\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-16\",\"name\":\"Page 16\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-16-slot-1\",\"imageId\":\"856AAZCdSQrA7ec_YzmoKCXXQ - Copy (3)-square.jpg-99656-1763122539297-ff5bdb3ddc2dc\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-17\",\"name\":\"Page 17\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-17-slot-1\",\"imageId\":\"856AAZCdSQrA7ec_YzmoKCXXQ - Copy (2)-square.jpg-99656-1763122539311-e51f845cdae7b8\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]},{\"id\":\"page-18\",\"name\":\"Page 18\",\"layoutId\":\"single\",\"background\":\"#ffffff\",\"text\":\"Add a caption...\",\"slots\":[{\"id\":\"page-18-slot-1\",\"imageId\":\"3dbAAZCdRpizWYOGK3WplFA1Q - Copy (3)-square.jpg-51730-1763122539321-b1d85957381658\",\"zoom\":1,\"rotation\":0,\"offsetX\":0,\"offsetY\":0}]}]},\"coverInfo\":{\"coverPhoto\":\"blob:http://localhost:5173/1fd30f38-3a8a-4e77-9693-6c97493f5ca1\",\"coverPhotoName\":\"Childanim.png\",\"coverPhotoRemoteUrl\":null,\"coverPhotoStatus\":\"uploaded\",\"coverPhotoPublicId\":null,\"albumTitle\":\"sadsa\",\"albumSubtitle\":\"sddsa\",\"coverColor\":\"#f5c150\",\"selectedFont\":{\"label\":\"Regant\",\"fontFamily\":\"\'London\', serif\"},\"specialNotes\":\"dsfsf\",\"selectedPages\":\"20 Pages\"},\"discountValue\":0}','24/1 , Gurgaon, Haryana, 122001','{\"paymentProvider\":\"razorpay\",\"paymentId\":\"pay_RfcKH153EiZmAB\",\"paymentOrderId\":\"order_RfcJzAYX6ftdly\",\"customerName\":\"Ankit Kumar\",\"discountValue\":0}','2025-11-14 12:17:50','2025-11-24 09:57:39'),
(3,1,'local-1763372631072','cancelled',1999.00,'INR',NULL,'NA, Gurgaon, Haryana, 122001','{\"paymentProvider\":\"razorpay\",\"paymentId\":\"pay_RglJ6Wevp6UULk\",\"paymentOrderId\":\"order_RglGM712osgS4D\",\"customerName\":\"Ankit Kumar\"}','2025-11-17 09:43:58','2025-11-19 05:10:47'),
(4,1,'local-1764133074185','processing',2499.00,'INR',NULL,'NA, NA, Haryana, 122001','{\"paymentProvider\":\"razorpay\",\"paymentId\":\"pay_RkFF5qta2r26VP\",\"paymentOrderId\":\"order_RkFEgHPVsEgHLM\",\"customerName\":\"Ankit Kumar\"}','2025-11-26 04:57:56','2025-11-26 04:57:56');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
commit;

--
-- Table structure for table `page_versions`
--

DROP TABLE IF EXISTS `page_versions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `page_versions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `album_page_id` bigint(20) unsigned NOT NULL,
  `version` int(11) NOT NULL,
  `content` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`content`)),
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `album_page_id` (`album_page_id`),
  CONSTRAINT `page_versions_ibfk_1` FOREIGN KEY (`album_page_id`) REFERENCES `album_pages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `page_versions`
--

/*!40000 ALTER TABLE `page_versions` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `page_versions` ENABLE KEYS */;
commit;

--
-- Table structure for table `payment_gateways`
--

DROP TABLE IF EXISTS `payment_gateways`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_gateways` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `provider` varchar(64) DEFAULT NULL,
  `mode` varchar(16) DEFAULT NULL,
  `public_key` text DEFAULT NULL,
  `secret_key` text DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_gateways`
--

/*!40000 ALTER TABLE `payment_gateways` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `payment_gateways` ENABLE KEYS */;
commit;

--
-- Table structure for table `payment_preferences`
--

DROP TABLE IF EXISTS `payment_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_preferences` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `tax_percent` decimal(5,2) DEFAULT NULL,
  `refund_mode` varchar(64) DEFAULT NULL,
  `log_retention_days` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_preferences`
--

/*!40000 ALTER TABLE `payment_preferences` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `payment_preferences` ENABLE KEYS */;
commit;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint(20) unsigned NOT NULL,
  `transaction_id` varchar(128) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(8) NOT NULL DEFAULT 'INR',
  `method` varchar(64) DEFAULT NULL,
  `status` enum('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `transaction_id` (`transaction_id`),
  KEY `payments_order_fk` (`order_id`),
  KEY `payments_status_idx` (`status`),
  CONSTRAINT `payments_order_fk` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `payments` VALUES
(1,2,'test_txn_1763363527114',1902.88,'INR','ONLINE','completed','2025-11-17 07:12:13');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
commit;

--
-- Table structure for table `product_settings`
--

DROP TABLE IF EXISTS `product_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `sku_prefix` varchar(16) DEFAULT NULL,
  `inventory_threshold` int(11) DEFAULT NULL,
  `default_weight_unit` varchar(8) DEFAULT NULL,
  `allow_backorders` tinyint(1) DEFAULT NULL,
  `auto_approve_reviews` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_settings`
--

/*!40000 ALTER TABLE `product_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `product_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `sku` varchar(64) DEFAULT NULL,
  `price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `status` enum('draft','active','archived') NOT NULL DEFAULT 'draft',
  `category_id` bigint(20) unsigned DEFAULT NULL,
  `description` text DEFAULT NULL,
  `images` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`images`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `products_category_fk` (`category_id`),
  CONSTRAINT `products_category_fk` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

/*!40000 ALTER TABLE `products` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
commit;

--
-- Table structure for table `project_drafts`
--

DROP TABLE IF EXISTS `project_drafts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_drafts` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `project_key` varchar(64) NOT NULL,
  `project_type` enum('album','book') NOT NULL,
  `step` int(10) unsigned NOT NULL DEFAULT 1,
  `title` varchar(255) DEFAULT NULL,
  `cover_image_url` text DEFAULT NULL,
  `payload` longtext DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `project_drafts_key_unique` (`project_key`),
  KEY `project_drafts_user_idx` (`user_id`),
  CONSTRAINT `project_drafts_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=112 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_drafts`
--

/*!40000 ALTER TABLE `project_drafts` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `project_drafts` VALUES
(107,1,'d2a8689f-ebfa-400a-87f1-9f71de2a8392','book',7,'AdAAFASF','https://res.cloudinary.com/dqlfhct28/image/upload/v1764654327/book-projects/hsngdstf1032s5kdhw3i.png','{\"version\":\"book/v1\",\"step\":7,\"orderData\":{\"recipientType\":\"CHILD\",\"imageType\":\"ORIGINAL\",\"ageGroup\":6,\"recipientName\":\"sasa\",\"bookSize\":\"8x8\",\"pages\":25,\"coverColor\":\"#fcc0c5\",\"font\":\"Canyon\",\"storyDescription\":\"sadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaafaASsadaaf\",\"customTitle\":\"AdAAFASF\",\"customSubtitle\":\"\",\"titlePosition\":{\"top\":36,\"left\":50},\"subtitlePosition\":{\"top\":58,\"left\":50},\"photos\":[{\"id\":\"de69ade660107f78e99b7099f6c4d74e.png-1425492-1761993781799-361ecee1ee2078\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764654327/book-projects/hsngdstf1032s5kdhw3i.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764654327/book-projects/hsngdstf1032s5kdhw3i.png\",\"originalFileName\":\"de69ade660107f78e99b7099f6c4d74e.png\",\"fileSize\":1425492,\"publicId\":null},{\"id\":\"8e3092239edd858fba7a5473e8d668bb.png-564356-1762146636000-457a4775bd3b98\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672849/book-projects/dkmaasshosa0ti0vwjdg.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672849/book-projects/dkmaasshosa0ti0vwjdg.png\",\"originalFileName\":\"8e3092239edd858fba7a5473e8d668bb.png\",\"fileSize\":564356,\"publicId\":null},{\"id\":\"2c119bc02b8a977372423fd9719d027b.png-477579-1762146636000-c0ffd201caec78\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/c7fquzhj900lyncuwg4t.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/c7fquzhj900lyncuwg4t.png\",\"originalFileName\":\"2c119bc02b8a977372423fd9719d027b.png\",\"fileSize\":477579,\"publicId\":null},{\"id\":\"8e3092239edd858fba7a5473e8d668bb.png-564356-1762146636000-4a7c679ff3603\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672853/book-projects/lzhjpw0qysc6aidt10oz.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672853/book-projects/lzhjpw0qysc6aidt10oz.png\",\"originalFileName\":\"8e3092239edd858fba7a5473e8d668bb.png\",\"fileSize\":564356,\"publicId\":null},{\"id\":\"369aac708f6fc43447ff8b542c99a6fe.png-596203-1762146636000-2cb4494c6f73\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/etdtvcucdn7etgfibo1p.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/etdtvcucdn7etgfibo1p.png\",\"originalFileName\":\"369aac708f6fc43447ff8b542c99a6fe.png\",\"fileSize\":596203,\"publicId\":null},{\"id\":\"c46e9390afa11b08b71856a22ad6fb85.png-510961-1762146636000-779a7222a4df38\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/fwxu399mmhzcae1p24br.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/fwxu399mmhzcae1p24br.png\",\"originalFileName\":\"c46e9390afa11b08b71856a22ad6fb85.png\",\"fileSize\":510961,\"publicId\":null},{\"id\":\"2e7c6b1423a4c4562c663e1b365a4340.png-1478567-1761993781686-804a77b6c8c2a\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/ijgzz3sczde6jhfl4to9.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672854/book-projects/ijgzz3sczde6jhfl4to9.png\",\"originalFileName\":\"2e7c6b1423a4c4562c663e1b365a4340.png\",\"fileSize\":1478567,\"publicId\":null},{\"id\":\"4df390937ff3618e4681e9d1c89e8444.png-1342091-1761993781715-4cd3297606ae5\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/dexjv0rpxieyaqch7pbo.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/dexjv0rpxieyaqch7pbo.png\",\"originalFileName\":\"4df390937ff3618e4681e9d1c89e8444.png\",\"fileSize\":1342091,\"publicId\":null},{\"id\":\"4e625886de26020646dc5c29601dde21.png-1144336-1761993781727-c4c3cc10b5e918\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/oqiejky6t1pvi7dad4xg.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/oqiejky6t1pvi7dad4xg.png\",\"originalFileName\":\"4e625886de26020646dc5c29601dde21.png\",\"fileSize\":1144336,\"publicId\":null},{\"id\":\"681c2fe1539420f1fd6671351d19d02a.png-1511188-1761993781753-ce5b2c8c971ba\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672860/book-projects/w6a0poh04p5d3knshlgw.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672860/book-projects/w6a0poh04p5d3knshlgw.png\",\"originalFileName\":\"681c2fe1539420f1fd6671351d19d02a.png\",\"fileSize\":1511188,\"publicId\":null},{\"id\":\"de69ade660107f78e99b7099f6c4d74e.png-1425492-1761993781799-e52041df714878\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/bafr0rrdwe0p72go00g0.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/bafr0rrdwe0p72go00g0.png\",\"originalFileName\":\"de69ade660107f78e99b7099f6c4d74e.png\",\"fileSize\":1425492,\"publicId\":null},{\"id\":\"wedding-1757328119.png-1324556-1761993781864-48b9acc785a82\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/gdqwctuwd3gba9mltptv.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672855/book-projects/gdqwctuwd3gba9mltptv.png\",\"originalFileName\":\"wedding-1757328119.png\",\"fileSize\":1324556,\"publicId\":null},{\"id\":\"5c2772661978b3a41dcc75f77daacdd9.jpg-364885-1758021273000-541f4ff30de868\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/z9fvrrm9iq1ejuwxaxcb.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/z9fvrrm9iq1ejuwxaxcb.jpg\",\"originalFileName\":\"5c2772661978b3a41dcc75f77daacdd9.jpg\",\"fileSize\":364885,\"publicId\":null},{\"id\":\"9fad18c8c87adfd6038e6eeb7b0a8270.jpeg-257854-1758021273000-170178174f2ac8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/buxkqnqpvuesxrdkodmj.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/buxkqnqpvuesxrdkodmj.jpg\",\"originalFileName\":\"9fad18c8c87adfd6038e6eeb7b0a8270.jpeg\",\"fileSize\":257854,\"publicId\":null},{\"id\":\"16e93694ec14ef682f0633b440631ae2.png-770571-1758021273000-8c45039eb62be\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/wtasx6ph6nqu4ymsjl4w.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/wtasx6ph6nqu4ymsjl4w.png\",\"originalFileName\":\"16e93694ec14ef682f0633b440631ae2.png\",\"fileSize\":770571,\"publicId\":null},{\"id\":\"4695cbde9709b9402161f375b9810487.png-557137-1758021273000-f27a94d27d45b\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/vtr4u1htdpawn93aytry.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672856/book-projects/vtr4u1htdpawn93aytry.png\",\"originalFileName\":\"4695cbde9709b9402161f375b9810487.png\",\"fileSize\":557137,\"publicId\":null},{\"id\":\"e3bea68e12b30fe9d5e4e160267f9595.jpg-364885-1758021273000-61bfd63f00fca\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/jjidzg9dqwuydixorwq7.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/jjidzg9dqwuydixorwq7.jpg\",\"originalFileName\":\"e3bea68e12b30fe9d5e4e160267f9595.jpg\",\"fileSize\":364885,\"publicId\":null},{\"id\":\"4f46eb80457964b4057645a064944ae4.png-485965-1757492479000-cc01a8bf89475\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/xytjxlsu17p7rmsef07z.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/xytjxlsu17p7rmsef07z.png\",\"originalFileName\":\"4f46eb80457964b4057645a064944ae4.png\",\"fileSize\":485965,\"publicId\":null},{\"id\":\"9f3c73329d48e32aba980a5460491deb.png-469593-1757492479000-7ffb5ba48ae79\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/jo0guvroy0sn9ezbwgx2.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/jo0guvroy0sn9ezbwgx2.png\",\"originalFileName\":\"9f3c73329d48e32aba980a5460491deb.png\",\"fileSize\":469593,\"publicId\":null},{\"id\":\"83ac9c678d1d4e5ed726a659e5792138.png-564821-1757492479000-7063af87320af8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/ycwvbbti4hgq5xegjjwt.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672857/book-projects/ycwvbbti4hgq5xegjjwt.png\",\"originalFileName\":\"83ac9c678d1d4e5ed726a659e5792138.png\",\"fileSize\":564821,\"publicId\":null},{\"id\":\"204b10a58d6457b0bd50e58dfe5fc33f.png-565018-1757492479000-2e7e4c43cd7f6\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/p1ttsv6uefbwaw5xbtl7.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/p1ttsv6uefbwaw5xbtl7.png\",\"originalFileName\":\"204b10a58d6457b0bd50e58dfe5fc33f.png\",\"fileSize\":565018,\"publicId\":null},{\"id\":\"8fd8f307277e0ac01d7a7f9eaef6d6dd.webp-48724-1756962510000-ad75cfe6d00648\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/przspbgnepw0ywcovnzk.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/przspbgnepw0ywcovnzk.webp\",\"originalFileName\":\"8fd8f307277e0ac01d7a7f9eaef6d6dd.webp\",\"fileSize\":48724,\"publicId\":null},{\"id\":\"219c7f909936c4dc7951ca5dcad2a8d9.webp-30656-1756962510000-473685887a8f\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/wqtgttnr2qjw85ili8y0.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/wqtgttnr2qjw85ili8y0.webp\",\"originalFileName\":\"219c7f909936c4dc7951ca5dcad2a8d9.webp\",\"fileSize\":30656,\"publicId\":null},{\"id\":\"8795a368206d5a70a419261e43abc55e.webp-27966-1756962510000-90eebcf55b075\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/vs2fzym84sybglbnki3g.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672858/book-projects/vs2fzym84sybglbnki3g.webp\",\"originalFileName\":\"8795a368206d5a70a419261e43abc55e.webp\",\"fileSize\":27966,\"publicId\":null},{\"id\":\"aefb44404077e457b0eba00b206d4b71.webp-22110-1756962510000-f047ec4f3f7df\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/agtqbnnwsdjkoa9pzuqd.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/agtqbnnwsdjkoa9pzuqd.webp\",\"originalFileName\":\"aefb44404077e457b0eba00b206d4b71.webp\",\"fileSize\":22110,\"publicId\":null},{\"id\":\"1.webp-30656-1756898593000-3d5294bbf7e8d\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/djxsynlekwu92mlehgti.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/djxsynlekwu92mlehgti.webp\",\"originalFileName\":\"1.webp\",\"fileSize\":30656,\"publicId\":null},{\"id\":\"3.webp-27966-1756898593000-d5ddda3191888\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/npmnpwinajrsmupkiyka.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/npmnpwinajrsmupkiyka.webp\",\"originalFileName\":\"3.webp\",\"fileSize\":27966,\"publicId\":null},{\"id\":\"4.webp-22110-1756898593000-32850fb4146a98\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/kvsdvkge4vplyauy3j9y.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764672859/book-projects/kvsdvkge4vplyauy3j9y.webp\",\"originalFileName\":\"4.webp\",\"fileSize\":22110,\"publicId\":null}],\"fullName\":\"\",\"phone\":\"\",\"email\":\"\",\"city\":\"\",\"state\":\"\",\"pincode\":\"\",\"address\":\"\",\"shippingFullName\":\"\",\"shippingPhone\":\"\",\"shippingEmail\":\"\",\"shippingCity\":\"\",\"shippingState\":\"\",\"shippingPincode\":\"\",\"shippingAddress\":\"\",\"shippingSameAsBilling\":true,\"paymentMethod\":\"\"}}','2025-12-02 05:45:10','2025-12-02 12:00:09'),
(108,1,'e6701c51-99a9-45fc-84fc-21fe698d517f','book',1,'jhbjhhg','https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/lvrbzpxtaqlf7pkoz9wg.png','{\"version\":\"book/v1\",\"step\":1,\"orderData\":{\"recipientType\":\"ADULT\",\"imageType\":\"ORIGINAL\",\"ageGroup\":13,\"recipientName\":\"ghgg\",\"bookSize\":\"8x8\",\"pages\":25,\"coverColor\":\"#ffffff\",\"font\":\"Rova\",\"storyDescription\":\"jvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvnvnbvcbvbnjvnmvn\",\"customTitle\":\"jhbjhhg\",\"customSubtitle\":\"\",\"titlePosition\":{\"top\":36,\"left\":50},\"subtitlePosition\":{\"top\":58,\"left\":50},\"photos\":[{\"id\":\"8e3092239edd858fba7a5473e8d668bb.png-564356-1762146636000-8e33329849e0d\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/lvrbzpxtaqlf7pkoz9wg.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/lvrbzpxtaqlf7pkoz9wg.png\",\"originalFileName\":\"8e3092239edd858fba7a5473e8d668bb.png\",\"fileSize\":564356,\"publicId\":null},{\"id\":\"2c119bc02b8a977372423fd9719d027b.png-477579-1762146636000-f1eb043a8903e\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/g2s6q7doopgywicop7fa.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/g2s6q7doopgywicop7fa.png\",\"originalFileName\":\"2c119bc02b8a977372423fd9719d027b.png\",\"fileSize\":477579,\"publicId\":null},{\"id\":\"369aac708f6fc43447ff8b542c99a6fe.png-596203-1762146636000-8485c5f6bb993\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/uekmakzhuc44ihfomcen.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/uekmakzhuc44ihfomcen.png\",\"originalFileName\":\"369aac708f6fc43447ff8b542c99a6fe.png\",\"fileSize\":596203,\"publicId\":null},{\"id\":\"c46e9390afa11b08b71856a22ad6fb85.png-510961-1762146636000-b296b3704082c8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656690/book-projects/i6npag9zf5rijwcsqhxt.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656690/book-projects/i6npag9zf5rijwcsqhxt.png\",\"originalFileName\":\"c46e9390afa11b08b71856a22ad6fb85.png\",\"fileSize\":510961,\"publicId\":null},{\"id\":\"2e7c6b1423a4c4562c663e1b365a4340.png-1478567-1761993781686-52635ec8e066d\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/pl0mmvxjtvtmw0llnoe7.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/pl0mmvxjtvtmw0llnoe7.png\",\"originalFileName\":\"2e7c6b1423a4c4562c663e1b365a4340.png\",\"fileSize\":1478567,\"publicId\":null},{\"id\":\"4df390937ff3618e4681e9d1c89e8444.png-1342091-1761993781715-3e2ab1bdbe58d\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/odpmiyjxxqwzmmfgua3n.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/odpmiyjxxqwzmmfgua3n.png\",\"originalFileName\":\"4df390937ff3618e4681e9d1c89e8444.png\",\"fileSize\":1342091,\"publicId\":null},{\"id\":\"4e625886de26020646dc5c29601dde21.png-1144336-1761993781727-9fa9c7e7c03d7\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/ghp4xnvm2sgk2cpbmixm.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656691/book-projects/ghp4xnvm2sgk2cpbmixm.png\",\"originalFileName\":\"4e625886de26020646dc5c29601dde21.png\",\"fileSize\":1144336,\"publicId\":null},{\"id\":\"681c2fe1539420f1fd6671351d19d02a.png-1511188-1761993781753-684d83939d4a58\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/oqzy0qicswwnfq5i4lab.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/oqzy0qicswwnfq5i4lab.png\",\"originalFileName\":\"681c2fe1539420f1fd6671351d19d02a.png\",\"fileSize\":1511188,\"publicId\":null},{\"id\":\"de69ade660107f78e99b7099f6c4d74e.png-1425492-1761993781799-41ff136c3659e\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/sdpp6szfecobo5aybfue.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/sdpp6szfecobo5aybfue.png\",\"originalFileName\":\"de69ade660107f78e99b7099f6c4d74e.png\",\"fileSize\":1425492,\"publicId\":null},{\"id\":\"wedding-1757328119.png-1324556-1761993781864-391de2215ecc28\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/pngqn0xcrwxjjdfrnhmz.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656692/book-projects/pngqn0xcrwxjjdfrnhmz.png\",\"originalFileName\":\"wedding-1757328119.png\",\"fileSize\":1324556,\"publicId\":null},{\"id\":\"5c2772661978b3a41dcc75f77daacdd9.jpg-364885-1758021273000-f92af70390746\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/vqpvzgvn0j7idt6mixim.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/vqpvzgvn0j7idt6mixim.jpg\",\"originalFileName\":\"5c2772661978b3a41dcc75f77daacdd9.jpg\",\"fileSize\":364885,\"publicId\":null},{\"id\":\"9fad18c8c87adfd6038e6eeb7b0a8270.jpeg-257854-1758021273000-c749760efc061\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/b7ulitsiqzr86qr52ipy.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/b7ulitsiqzr86qr52ipy.jpg\",\"originalFileName\":\"9fad18c8c87adfd6038e6eeb7b0a8270.jpeg\",\"fileSize\":257854,\"publicId\":null},{\"id\":\"16e93694ec14ef682f0633b440631ae2.png-770571-1758021273000-6a1c0aa8ff2948\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/lr9kaq4cnvc3dxvitf12.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/lr9kaq4cnvc3dxvitf12.png\",\"originalFileName\":\"16e93694ec14ef682f0633b440631ae2.png\",\"fileSize\":770571,\"publicId\":null},{\"id\":\"4695cbde9709b9402161f375b9810487.png-557137-1758021273000-18d0f96b0ba6f8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/lbgykufltshckdsoovqi.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/lbgykufltshckdsoovqi.png\",\"originalFileName\":\"4695cbde9709b9402161f375b9810487.png\",\"fileSize\":557137,\"publicId\":null},{\"id\":\"e3bea68e12b30fe9d5e4e160267f9595.jpg-364885-1758021273000-2d58fabf286038\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/nqy8f0zzmebggq2ovmxm.jpg\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/nqy8f0zzmebggq2ovmxm.jpg\",\"originalFileName\":\"e3bea68e12b30fe9d5e4e160267f9595.jpg\",\"fileSize\":364885,\"publicId\":null},{\"id\":\"4f46eb80457964b4057645a064944ae4.png-485965-1757492479000-cc2323f35675d\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/qpt8tof1wjmbmzgcs3o3.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656699/book-projects/qpt8tof1wjmbmzgcs3o3.png\",\"originalFileName\":\"4f46eb80457964b4057645a064944ae4.png\",\"fileSize\":485965,\"publicId\":null},{\"id\":\"9f3c73329d48e32aba980a5460491deb.png-469593-1757492479000-110937e0e53c4\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/fedglnh0gj457yqs8nnx.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/fedglnh0gj457yqs8nnx.png\",\"originalFileName\":\"9f3c73329d48e32aba980a5460491deb.png\",\"fileSize\":469593,\"publicId\":null},{\"id\":\"83ac9c678d1d4e5ed726a659e5792138.png-564821-1757492479000-defe9807a9c508\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/gfayzxb2pdm2zoly5yei.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/gfayzxb2pdm2zoly5yei.png\",\"originalFileName\":\"83ac9c678d1d4e5ed726a659e5792138.png\",\"fileSize\":564821,\"publicId\":null},{\"id\":\"204b10a58d6457b0bd50e58dfe5fc33f.png-565018-1757492479000-6b7eed49124ac\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/sbkccrl10yiftvk3f61h.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/sbkccrl10yiftvk3f61h.png\",\"originalFileName\":\"204b10a58d6457b0bd50e58dfe5fc33f.png\",\"fileSize\":565018,\"publicId\":null},{\"id\":\"8fd8f307277e0ac01d7a7f9eaef6d6dd.webp-48724-1756962510000-d6e750c6cefea\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/rfvidg905otxsl2qwuxr.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/rfvidg905otxsl2qwuxr.webp\",\"originalFileName\":\"8fd8f307277e0ac01d7a7f9eaef6d6dd.webp\",\"fileSize\":48724,\"publicId\":null},{\"id\":\"219c7f909936c4dc7951ca5dcad2a8d9.webp-30656-1756962510000-c0780efbc3db18\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/q0ppakqw77maakemvhd5.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/q0ppakqw77maakemvhd5.webp\",\"originalFileName\":\"219c7f909936c4dc7951ca5dcad2a8d9.webp\",\"fileSize\":30656,\"publicId\":null},{\"id\":\"8795a368206d5a70a419261e43abc55e.webp-27966-1756962510000-60ba56ec4a0758\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/r5tjmaqw8kq3az5fsceo.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/r5tjmaqw8kq3az5fsceo.webp\",\"originalFileName\":\"8795a368206d5a70a419261e43abc55e.webp\",\"fileSize\":27966,\"publicId\":null},{\"id\":\"aefb44404077e457b0eba00b206d4b71.webp-22110-1756962510000-3ceab738517ea8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/wcnpvwgd0j6cgemkdvf5.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656700/book-projects/wcnpvwgd0j6cgemkdvf5.webp\",\"originalFileName\":\"aefb44404077e457b0eba00b206d4b71.webp\",\"fileSize\":22110,\"publicId\":null},{\"id\":\"1.webp-30656-1756898593000-c2b3993dc6ad98\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/wordwzquoni1jgwsrtt7.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/wordwzquoni1jgwsrtt7.webp\",\"originalFileName\":\"1.webp\",\"fileSize\":30656,\"publicId\":null},{\"id\":\"3.webp-27966-1756898593000-1f028dc2b7b9b\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/oixhczybvq2ckud3r6qc.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/oixhczybvq2ckud3r6qc.webp\",\"originalFileName\":\"3.webp\",\"fileSize\":27966,\"publicId\":null},{\"id\":\"4.webp-22110-1756898593000-1adae98ed72758\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/byqhbui1dgezfjj2h3ei.webp\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764656701/book-projects/byqhbui1dgezfjj2h3ei.webp\",\"originalFileName\":\"4.webp\",\"fileSize\":22110,\"publicId\":null}],\"fullName\":\"\",\"phone\":\"\",\"email\":\"\",\"city\":\"\",\"state\":\"\",\"pincode\":\"\",\"address\":\"\",\"shippingFullName\":\"\",\"shippingPhone\":\"\",\"shippingEmail\":\"\",\"shippingCity\":\"\",\"shippingState\":\"\",\"shippingPincode\":\"\",\"shippingAddress\":\"\",\"shippingSameAsBilling\":true,\"paymentMethod\":\"\"}}','2025-12-02 06:24:50','2025-12-02 12:56:02'),
(109,1,'cf615cf1-85cd-4ab7-9aa3-e3694be2cb2a','album',1,'Untitled Album','/src/assets/1.jpg','{\"version\":\"album/v1\",\"step\":1,\"coverInfo\":{\"coverPhoto\":\"/src/assets/1.jpg\",\"coverPhotoName\":\"Sample-cover.jpg\",\"coverPhotoRemoteUrl\":null,\"coverPhotoStatus\":\"idle\",\"coverPhotoPublicId\":null,\"albumTitle\":\"\",\"albumSubtitle\":\"\",\"coverColor\":\"#0f3b2c\",\"selectedFont\":{\"label\":\"Canyon\",\"fontFamily\":\"\'Buffalo\', cursive\"},\"specialNotes\":\"\",\"selectedPages\":\"20 Pages\"},\"photos\":[],\"builderState\":null,\"resumePageId\":null,\"cartSnapshot\":null,\"cartDiscount\":0}','2025-12-02 12:25:19','2025-12-02 12:25:19'),
(110,1,'bc9cbcea-ee7c-4c66-a49b-65dcfcaa6128','album',1,'Untitled Album','/src/assets/1.jpg','{\"version\":\"album/v1\",\"step\":1,\"coverInfo\":{\"coverPhoto\":\"/src/assets/1.jpg\",\"coverPhotoName\":\"Sample-cover.jpg\",\"coverPhotoRemoteUrl\":null,\"coverPhotoStatus\":\"idle\",\"coverPhotoPublicId\":null,\"albumTitle\":\"\",\"albumSubtitle\":\"\",\"coverColor\":\"#0f3b2c\",\"selectedFont\":{\"label\":\"Canyon\",\"fontFamily\":\"\'Buffalo\', cursive\"},\"specialNotes\":\"\",\"selectedPages\":\"20 Pages\"},\"photos\":[],\"builderState\":null,\"resumePageId\":null,\"cartSnapshot\":null,\"cartDiscount\":0}','2025-12-02 12:27:15','2025-12-02 12:27:15'),
(111,1,'5e58d74c-058e-4aa0-b2fe-9c0a1a0eea88','book',5,'gjfhg','https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/ayeprtv87td5h4ggizqf.png','{\"version\":\"book/v1\",\"step\":5,\"orderData\":{\"recipientType\":\"CHILD\",\"imageType\":\"ORIGINAL\",\"ageGroup\":6,\"recipientName\":\"gjhj\",\"bookSize\":\"8x8\",\"pages\":25,\"coverColor\":\"#edb8cf\",\"font\":\"Moon\",\"storyDescription\":\"<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 step7-photo-grid\\\">\\n<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 step7-photo-grid\\\">\\n<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 step7-photo-grid\\\">\\n<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 step7-photo-grid\\\">\\n<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 step7-photo-grid\\\">\\n<div className=\\\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-\",\"customTitle\":\"gjfhg\",\"customSubtitle\":\"\",\"titlePosition\":{\"top\":36,\"left\":50},\"subtitlePosition\":{\"top\":58,\"left\":50},\"photos\":[{\"id\":\"addtocart.png-104107-1762845734757-f3598ee2ac494\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/ayeprtv87td5h4ggizqf.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/ayeprtv87td5h4ggizqf.png\",\"originalFileName\":\"addtocart.png\",\"fileSize\":104107,\"publicId\":null},{\"id\":\"Admin Panel Temp.png-54480-1763702121263-adfcf6f6608ac\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/xhssclccgrdks6za3jqm.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/xhssclccgrdks6za3jqm.png\",\"originalFileName\":\"Admin Panel Temp.png\",\"fileSize\":54480,\"publicId\":null},{\"id\":\"paymentgateway.png-61888-1763032811789-c51873377a48b\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/cfrhbixgwjkbqfo37oyd.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/cfrhbixgwjkbqfo37oyd.png\",\"originalFileName\":\"paymentgateway.png\",\"fileSize\":61888,\"publicId\":null},{\"id\":\"Screenshot 2025-08-30 163253.png-57392-1756551773078-4634fe5da09fb8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678883/book-projects/tl5aporuk3u21cdcwljv.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678883/book-projects/tl5aporuk3u21cdcwljv.png\",\"originalFileName\":\"Screenshot 2025-08-30 163253.png\",\"fileSize\":57392,\"publicId\":null},{\"id\":\"Screenshot 2025-08-30 205131.png-467815-1756567291678-74be83ef249e\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/ws52ampvfmu3nrffmaz2.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/ws52ampvfmu3nrffmaz2.png\",\"originalFileName\":\"Screenshot 2025-08-30 205131.png\",\"fileSize\":467815,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 194653.png-4207-1756822613632-44d68eecb9d408\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/kaxckqsladvg9gdidlpi.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/kaxckqsladvg9gdidlpi.png\",\"originalFileName\":\"Screenshot 2025-09-02 194653.png\",\"fileSize\":4207,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 195907.png-12133-1756823347102-1ba768579efae\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/mjdbqcwaunmwelncj357.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/mjdbqcwaunmwelncj357.png\",\"originalFileName\":\"Screenshot 2025-09-02 195907.png\",\"fileSize\":12133,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 200206.png-38145-1756823526445-465db23258f668\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/cru4uhyqkkjbgn6t28ye.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/cru4uhyqkkjbgn6t28ye.png\",\"originalFileName\":\"Screenshot 2025-09-02 200206.png\",\"fileSize\":38145,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 201010.png-34825-1756824010378-3c0966c3e7249\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/lao0eivblchbzq7eotet.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/lao0eivblchbzq7eotet.png\",\"originalFileName\":\"Screenshot 2025-09-02 201010.png\",\"fileSize\":34825,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 202551.png-113463-1756824951125-dbfd5943536128\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678887/book-projects/kklqixb8g56jtw9tlbcg.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678887/book-projects/kklqixb8g56jtw9tlbcg.png\",\"originalFileName\":\"Screenshot 2025-09-02 202551.png\",\"fileSize\":113463,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 203158.png-136302-1756825318671-b6fa56a21c35d8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/q1zqc1ybc8vwsvcqjvdw.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/q1zqc1ybc8vwsvcqjvdw.png\",\"originalFileName\":\"Screenshot 2025-09-02 203158.png\",\"fileSize\":136302,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 203332.png-142365-1756825412830-71c90a399c66e8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/uja3pcchpdiosyt7av0i.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/uja3pcchpdiosyt7av0i.png\",\"originalFileName\":\"Screenshot 2025-09-02 203332.png\",\"fileSize\":142365,\"publicId\":null},{\"id\":\"Screenshot 2025-09-03 150541.png-21402-1756892141964-ea6ff05ab99e88\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/fxtgtcdhiqzwmlk8lpot.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678886/book-projects/fxtgtcdhiqzwmlk8lpot.png\",\"originalFileName\":\"Screenshot 2025-09-03 150541.png\",\"fileSize\":21402,\"publicId\":null},{\"id\":\"Screenshot 2025-09-03 152536.png-88411-1756893336823-1ed5570ae7c1\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/oz0mpelsm8gdzsogn299.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/oz0mpelsm8gdzsogn299.png\",\"originalFileName\":\"Screenshot 2025-09-03 152536.png\",\"fileSize\":88411,\"publicId\":null},{\"id\":\"Screenshot 2025-09-03 153610.png-24382-1756893970158-b38c9a8e6c8f08\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/v4qsmvkh8z1p1lfjcod6.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/v4qsmvkh8z1p1lfjcod6.png\",\"originalFileName\":\"Screenshot 2025-09-03 153610.png\",\"fileSize\":24382,\"publicId\":null},{\"id\":\"Screenshot 2025-09-03 162543.png-20173-1756896943814-91256e78f9eaf8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/pwwdvrkyicgh0so0jyll.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678884/book-projects/pwwdvrkyicgh0so0jyll.png\",\"originalFileName\":\"Screenshot 2025-09-03 162543.png\",\"fileSize\":20173,\"publicId\":null},{\"id\":\"Screenshot 2025-09-03 162552.png-20035-1756896952997-bfb41b3a3bfd78\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/diakvtpugiyzfevwzevw.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678885/book-projects/diakvtpugiyzfevwzevw.png\",\"originalFileName\":\"Screenshot 2025-09-03 162552.png\",\"fileSize\":20035,\"publicId\":null},{\"id\":\"addtocart.png-104107-1762845734757-dc1923e510838\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/zammyyw4men891hg0kv6.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/zammyyw4men891hg0kv6.png\",\"originalFileName\":\"addtocart.png\",\"fileSize\":104107,\"publicId\":null},{\"id\":\"Admin Panel Temp.png-54480-1763702121263-a9d01d94fa295\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/ir0hqfwlirvw6akfe8rh.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/ir0hqfwlirvw6akfe8rh.png\",\"originalFileName\":\"Admin Panel Temp.png\",\"fileSize\":54480,\"publicId\":null},{\"id\":\"paymentgateway.png-61888-1763032811789-a5f83da0627238\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/er9ctafdfpwuci6gcvvh.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/er9ctafdfpwuci6gcvvh.png\",\"originalFileName\":\"paymentgateway.png\",\"fileSize\":61888,\"publicId\":null},{\"id\":\"Screenshot 2025-08-30 163253.png-57392-1756551773078-36e80e758050f8\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/fgkfd0t7pdt5zpowauq0.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/fgkfd0t7pdt5zpowauq0.png\",\"originalFileName\":\"Screenshot 2025-08-30 163253.png\",\"fileSize\":57392,\"publicId\":null},{\"id\":\"Screenshot 2025-08-30 205131.png-467815-1756567291678-e15e3ee49c8968\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/nn6jonmophxaruqk1lll.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/nn6jonmophxaruqk1lll.png\",\"originalFileName\":\"Screenshot 2025-08-30 205131.png\",\"fileSize\":467815,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 194653.png-4207-1756822613632-a8576cffc26f18\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/sksl7puxiy5ndcq1s1ht.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/sksl7puxiy5ndcq1s1ht.png\",\"originalFileName\":\"Screenshot 2025-09-02 194653.png\",\"fileSize\":4207,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 195907.png-12133-1756823347102-feaf056f4ce7b\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/lsl9ucu2l3xtygfp6fwk.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/lsl9ucu2l3xtygfp6fwk.png\",\"originalFileName\":\"Screenshot 2025-09-02 195907.png\",\"fileSize\":12133,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 200206.png-38145-1756823526445-228692e8fda07\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/lwsqoezyq0emtbbwxbyv.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678891/book-projects/lwsqoezyq0emtbbwxbyv.png\",\"originalFileName\":\"Screenshot 2025-09-02 200206.png\",\"fileSize\":38145,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 201010.png-34825-1756824010378-b2776edcbd2e88\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678892/book-projects/mjjaaiph7l8m614nbeww.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678892/book-projects/mjjaaiph7l8m614nbeww.png\",\"originalFileName\":\"Screenshot 2025-09-02 201010.png\",\"fileSize\":34825,\"publicId\":null},{\"id\":\"Screenshot 2025-09-02 202551.png-113463-1756824951125-f38106c6e16548\",\"url\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678892/book-projects/ccxwv7josm5ku7lmcc5o.png\",\"remoteUrl\":\"https://res.cloudinary.com/dqlfhct28/image/upload/v1764678892/book-projects/ccxwv7josm5ku7lmcc5o.png\",\"originalFileName\":\"Screenshot 2025-09-02 202551.png\",\"fileSize\":113463,\"publicId\":null}],\"fullName\":\"\",\"phone\":\"\",\"email\":\"\",\"city\":\"\",\"state\":\"\",\"pincode\":\"\",\"address\":\"\",\"shippingFullName\":\"\",\"shippingPhone\":\"\",\"shippingEmail\":\"\",\"shippingCity\":\"\",\"shippingState\":\"\",\"shippingPincode\":\"\",\"shippingAddress\":\"\",\"shippingSameAsBilling\":true,\"paymentMethod\":\"\"}}','2025-12-02 12:34:44','2025-12-02 12:57:55');
/*!40000 ALTER TABLE `project_drafts` ENABLE KEYS */;
commit;

--
-- Table structure for table `refunds`
--

DROP TABLE IF EXISTS `refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `refunds` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `payment_id` bigint(20) unsigned NOT NULL,
  `refund_reference` varchar(128) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `status` enum('pending','processing','completed','rejected') NOT NULL DEFAULT 'pending',
  `processed_by` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `refunds_payment_fk` (`payment_id`),
  KEY `refunds_status_idx` (`status`),
  CONSTRAINT `refunds_payment_fk` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refunds`
--

/*!40000 ALTER TABLE `refunds` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `refunds` ENABLE KEYS */;
commit;

--
-- Table structure for table `revenue_daily`
--

DROP TABLE IF EXISTS `revenue_daily`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `revenue_daily` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `total_revenue` decimal(12,2) NOT NULL DEFAULT 0.00,
  `total_orders` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `revenue_daily`
--

/*!40000 ALTER TABLE `revenue_daily` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `revenue_daily` ENABLE KEYS */;
commit;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint(20) unsigned NOT NULL,
  `user_id` bigint(20) unsigned NOT NULL,
  `rating` tinyint(3) unsigned NOT NULL DEFAULT 5,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `title` varchar(255) DEFAULT NULL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `reviews_product_fk` (`product_id`),
  KEY `reviews_user_fk` (`user_id`),
  CONSTRAINT `reviews_product_fk` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `reviews_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
commit;

--
-- Table structure for table `security_events`
--

DROP TABLE IF EXISTS `security_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `security_events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `event_type` varchar(64) DEFAULT NULL,
  `severity` varchar(16) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `security_events`
--

/*!40000 ALTER TABLE `security_events` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `security_events` ENABLE KEYS */;
commit;

--
-- Table structure for table `security_settings`
--

DROP TABLE IF EXISTS `security_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `security_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `enforce_2fa` tinyint(1) DEFAULT NULL,
  `ip_whitelist` text DEFAULT NULL,
  `login_attempt_limit` int(11) DEFAULT NULL,
  `auto_logout_minutes` int(11) DEFAULT NULL,
  `session_expiry_hours` int(11) DEFAULT NULL,
  `password_strength` varchar(32) DEFAULT NULL,
  `block_suspicious_users` tinyint(1) DEFAULT NULL,
  `notify_on_suspicious_activity` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `security_settings`
--

/*!40000 ALTER TABLE `security_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `security_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `settings_audit_logs`
--

DROP TABLE IF EXISTS `settings_audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `settings_audit_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `module_key` varchar(64) NOT NULL,
  `actor` varchar(255) NOT NULL,
  `action` varchar(128) NOT NULL,
  `summary` varchar(255) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `settings_audit_logs_module_idx` (`module_key`),
  CONSTRAINT `settings_audit_logs_module_fk` FOREIGN KEY (`module_key`) REFERENCES `settings_modules` (`module_key`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings_audit_logs`
--

/*!40000 ALTER TABLE `settings_audit_logs` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `settings_audit_logs` VALUES
(1,'general','system','update','General Settings updated','{\"keys\":[\"websiteName\",\"logoUrl\",\"faviconUrl\",\"contactEmail\",\"contactPhone\",\"defaultCurrency\",\"defaultTimezone\",\"maintenanceMode\",\"themeMode\",\"languages\",\"primaryLanguage\"]}','2025-11-17 05:44:00'),
(2,'general','system','update','General Settings updated','{\"keys\":[\"websiteName\",\"logoUrl\",\"faviconUrl\",\"contactEmail\",\"contactPhone\",\"defaultCurrency\",\"defaultTimezone\",\"maintenanceMode\",\"themeMode\",\"languages\",\"primaryLanguage\"]}','2025-11-17 05:44:17');
/*!40000 ALTER TABLE `settings_audit_logs` ENABLE KEYS */;
commit;

--
-- Table structure for table `settings_modules`
--

DROP TABLE IF EXISTS `settings_modules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `settings_modules` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `module_key` varchar(64) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` varchar(600) DEFAULT NULL,
  `category` varchar(64) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'draft',
  `display_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `module_key` (`module_key`)
) ENGINE=InnoDB AUTO_INCREMENT=1516 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings_modules`
--

/*!40000 ALTER TABLE `settings_modules` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `settings_modules` VALUES
(1,'general','General Settings','Global branding, contact, and localization preferences for the storefront and admin panel.','Foundation','attention',0,'2025-11-17 05:34:38','2025-11-17 05:44:00'),
(2,'profile','Admin Profile','Self-service controls for each admin account.','Identity','draft',1,'2025-11-17 05:34:39','2025-11-17 05:34:39'),
(3,'roles','Roles & Permissions','Fine-grained access control for the admin workspace.','Governance','draft',2,'2025-11-17 05:34:39','2025-11-17 05:34:39'),
(4,'security','Security Settings','Fraud prevention and secure session policies.','Governance','draft',3,'2025-11-17 05:34:40','2025-11-17 05:34:40'),
(5,'payments','Payment & Gateway','Manage Razorpay and payment rules.','Revenue','draft',4,'2025-11-17 05:34:40','2025-11-17 05:34:40'),
(6,'notifications','Notification Settings','Configure notification channels and event routing.','Engagement','draft',5,'2025-11-17 05:34:41','2025-11-17 05:34:41'),
(7,'smtp','SMTP Email','Email gateway credentials with test trigger.','Engagement','draft',6,'2025-11-17 05:34:42','2025-11-17 05:34:42'),
(8,'sms','SMS Gateway','Transactional SMS provider configuration.','Engagement','draft',7,'2025-11-17 05:34:42','2025-11-17 05:34:42'),
(9,'cms','Website Content','Homepage banners, offers, and policy content management.','Experience','draft',8,'2025-11-17 05:34:43','2025-11-17 05:34:43'),
(10,'delivery','Delivery Settings','Shipping zones, courier integrations, and delivery slots.','Operations','draft',9,'2025-11-17 05:34:43','2025-11-17 05:34:43'),
(11,'products','Product Settings','Catalog defaults and inventory policies.','Operations','draft',10,'2025-11-17 05:34:44','2025-11-17 05:34:44'),
(12,'orders','Order Settings','Order lifecycle automation and compliance.','Operations','draft',11,'2025-11-17 05:34:45','2025-11-17 05:34:45'),
(13,'analytics','Analytics Settings','Control tracking providers, dashboards, and retention.','Insights','draft',12,'2025-11-17 05:34:45','2025-11-17 05:34:45'),
(14,'backups','Backup & Data','Schedule exports and manage storage locations.','Reliability','draft',13,'2025-11-17 05:34:46','2025-11-17 05:34:46'),
(15,'developer','Developer & API','API keys, webhook endpoints, and rate limits.','Integrations','draft',14,'2025-11-17 05:34:47','2025-11-17 05:34:47');
/*!40000 ALTER TABLE `settings_modules` ENABLE KEYS */;
commit;

--
-- Table structure for table `settings_store`
--

DROP TABLE IF EXISTS `settings_store`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `settings_store` (
  `module_key` varchar(64) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`payload`)),
  `version` int(11) NOT NULL DEFAULT 1,
  `updated_by` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`module_key`),
  CONSTRAINT `settings_store_module_fk` FOREIGN KEY (`module_key`) REFERENCES `settings_modules` (`module_key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings_store`
--

/*!40000 ALTER TABLE `settings_store` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `settings_store` VALUES
('analytics','{\"googleAnalyticsId\":\"\",\"facebookPixelId\":\"\",\"sessionRecording\":false,\"retentionMonths\":13,\"dashboards\":[\"revenue\",\"conversion\",\"marketing\"]}',1,'system','2025-11-17 05:34:46'),
('backups','{\"schedule\":\"daily\",\"backupTime\":\"02:00\",\"storageProvider\":\"s3\",\"storageBucket\":\"studioflow-backups\",\"retentionDays\":30,\"autoVerify\":true}',1,'system','2025-11-17 05:34:46'),
('cms','{\"homepageBannerStyle\":\"grid\",\"offersEnabled\":true,\"sliderAutoplay\":true,\"aboutUs\":\"\",\"termsUrl\":\"/terms\",\"privacyUrl\":\"/privacy\",\"refundUrl\":\"/refund\"}',1,'system','2025-11-17 05:34:43'),
('delivery','{\"defaultCourier\":\"delhivery\",\"enableCOD\":true,\"minimumOrderValue\":500,\"deliveryWindow\":\"9am-9pm\",\"zoneStrategy\":\"pincode\",\"slotIntervalMinutes\":120}',1,'system','2025-11-17 05:34:44'),
('developer','{\"rateLimitPerMinute\":600,\"webhookUrl\":\"\",\"webhookSecret\":\"\",\"apiVersion\":\"2024-11\",\"allowPublicDocs\":true}',1,'system','2025-11-17 05:34:47'),
('general','{\"websiteName\":\"\",\"logoUrl\":\"\",\"faviconUrl\":\"\",\"contactEmail\":\"support@studioflow.app\",\"contactPhone\":\"+91 98765 43210\",\"defaultCurrency\":\"INR\",\"defaultTimezone\":\"Asia/Kolkata\",\"maintenanceMode\":false,\"themeMode\":\"light\",\"languages\":[\"en\"],\"primaryLanguage\":\"en\"}',3,'system','2025-11-17 05:44:17'),
('notifications','{\"emailProvider\":\"smtp\",\"smsProvider\":\"twilio\",\"pushProvider\":\"fcm\",\"events\":{\"newOrder\":[\"email\",\"push\"],\"paymentFailure\":[\"email\",\"sms\"],\"lowStock\":[\"email\"],\"newUser\":[\"email\"],\"highValueOrder\":[\"email\",\"push\"],\"ticketCreated\":[\"email\",\"push\"]}}',1,'system','2025-11-17 05:34:41'),
('orders','{\"autoCancelHours\":48,\"invoicePrefix\":\"SFY\",\"returnWindowDays\":7,\"fraudCheckThreshold\":50000,\"requireSignature\":true}',1,'system','2025-11-17 05:34:45'),
('payments','{\"mode\":\"test\",\"razorpayKey\":\"\",\"razorpaySecret\":\"\",\"taxPercent\":18,\"refundMode\":\"manual_review\",\"logRetentionDays\":30}',1,'system','2025-11-17 05:34:41'),
('products','{\"skuPrefix\":\"STF\",\"inventoryThreshold\":10,\"defaultWeightUnit\":\"kg\",\"allowBackorders\":false,\"autoApproveReviews\":false}',1,'system','2025-11-17 05:34:44'),
('profile','{\"fullName\":\"Admin User\",\"email\":\"admin@studioflow.app\",\"phone\":\"+91 99999 88888\",\"twoFactorEnabled\":true,\"autoLogoutAllSessions\":false}',1,'system','2025-11-17 05:34:39'),
('roles','{\"defaultRole\":\"support_analyst\",\"permissionTemplate\":\"balanced\",\"autoDeactivateInactive\":true,\"auditRetentionDays\":90}',1,'system','2025-11-17 05:34:39'),
('security','{\"enforce2FA\":true,\"ipWhitelist\":\"\",\"loginAttemptLimit\":5,\"autoLogoutMinutes\":30,\"sessionExpiryHours\":8,\"passwordStrength\":\"strong\",\"blockSuspiciousUsers\":true,\"notifyOnSuspiciousActivity\":true}',1,'system','2025-11-17 05:34:40'),
('sms','{\"provider\":\"twilio\",\"apiKey\":\"\",\"apiSecret\":\"\",\"senderId\":\"STUDIO\",\"defaultCountryCode\":\"+91\"}',1,'system','2025-11-17 05:34:43'),
('smtp','{\"host\":\"smtp.gmail.com\",\"port\":587,\"username\":\"noreply@studioflow.app\",\"password\":\"\",\"encryption\":\"tls\",\"fromName\":\"StudioFlow Alerts\"}',1,'system','2025-11-17 05:34:42');
/*!40000 ALTER TABLE `settings_store` ENABLE KEYS */;
commit;

--
-- Table structure for table `shipping_zones`
--

DROP TABLE IF EXISTS `shipping_zones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `shipping_zones` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `strategy` varchar(32) DEFAULT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload`)),
  `cod_enabled` tinyint(1) DEFAULT NULL,
  `min_order_value` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shipping_zones`
--

/*!40000 ALTER TABLE `shipping_zones` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `shipping_zones` ENABLE KEYS */;
commit;

--
-- Table structure for table `sms_gateways`
--

DROP TABLE IF EXISTS `sms_gateways`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sms_gateways` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `provider` varchar(64) DEFAULT NULL,
  `api_key` text DEFAULT NULL,
  `api_secret` text DEFAULT NULL,
  `sender_id` varchar(32) DEFAULT NULL,
  `default_country_code` varchar(8) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sms_gateways`
--

/*!40000 ALTER TABLE `sms_gateways` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `sms_gateways` ENABLE KEYS */;
commit;

--
-- Table structure for table `smtp_settings`
--

DROP TABLE IF EXISTS `smtp_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `smtp_settings` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `host` varchar(255) DEFAULT NULL,
  `port` int(11) DEFAULT NULL,
  `username` varchar(255) DEFAULT NULL,
  `password` text DEFAULT NULL,
  `encryption` varchar(16) DEFAULT NULL,
  `from_name` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `smtp_settings`
--

/*!40000 ALTER TABLE `smtp_settings` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `smtp_settings` ENABLE KEYS */;
commit;

--
-- Table structure for table `support_tickets`
--

DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `support_tickets` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `subject` varchar(255) NOT NULL,
  `category` varchar(64) NOT NULL DEFAULT 'general',
  `status` enum('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  `priority` enum('low','medium','high') NOT NULL DEFAULT 'medium',
  `assigned_to` bigint(20) unsigned DEFAULT NULL,
  `last_activity_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `support_ticket_user_fk` (`user_id`),
  CONSTRAINT `support_ticket_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_tickets`
--

/*!40000 ALTER TABLE `support_tickets` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `support_tickets` ENABLE KEYS */;
commit;

--
-- Table structure for table `ticket_messages`
--

DROP TABLE IF EXISTS `ticket_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ticket_messages` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `ticket_id` bigint(20) unsigned NOT NULL,
  `sender_id` varchar(64) NOT NULL,
  `sender_type` enum('user','admin') NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `ticket_messages_ticket_idx` (`ticket_id`),
  CONSTRAINT `ticket_messages_ticket_fk` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ticket_messages`
--

/*!40000 ALTER TABLE `ticket_messages` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `ticket_messages` ENABLE KEYS */;
commit;

--
-- Table structure for table `traffic_sources`
--

DROP TABLE IF EXISTS `traffic_sources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `traffic_sources` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `source` varchar(128) NOT NULL,
  `visits` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `traffic_sources`
--

/*!40000 ALTER TABLE `traffic_sources` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `traffic_sources` ENABLE KEYS */;
commit;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `mobile_no` varchar(20) NOT NULL,
  `email_id` varchar(255) NOT NULL,
  `city` varchar(100) DEFAULT NULL,
  `pincode` varchar(10) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `created_by` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `mobile_no` (`mobile_no`),
  UNIQUE KEY `email_id` (`email_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

/*!40000 ALTER TABLE `user` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `user` VALUES
(1,'Ankit Kumar','9718991742','Ankitbrmn007@gmail.com','Gurgaon','122001','House No. 24, Gali no. 1, Bhawani Enclave, Basai Road','SFY','2025-11-12 09:34:47'),
(2,'Atul','6386309770','sample@gmail.com','ggn','122001','js','SFY','2025-11-12 09:39:24'),
(3,'Atul','9565133622','atulwhyshy@gmail.com','Gurugram','122001','G-Town ','SFY','2025-11-17 11:48:50');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
commit;

--
-- Table structure for table `user_activity_logs`
--

DROP TABLE IF EXISTS `user_activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_activity_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) unsigned NOT NULL,
  `activity` varchar(255) NOT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_activity_user_idx` (`user_id`),
  KEY `idx_user_activity_user_created` (`user_id`,`created_at`),
  CONSTRAINT `user_activity_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_activity_logs`
--

/*!40000 ALTER TABLE `user_activity_logs` DISABLE KEYS */;
set autocommit=0;
INSERT INTO `user_activity_logs` VALUES
(1,3,'birthday_questionnaire','{\"answers\":{\"bestMemory\":\"asdvbndnsdmffvnsdf\",\"activities\":\"dfbmndsfvndbvbn\",\"favoriteThing\":\"nmvsdnbv\"},\"source\":\"birthday-occasions\"}','2025-11-17 12:24:51'),
(2,3,'anniversary_questionnaire','{\"answers\":{\"impression\":\"zcznmlvf\",\"realization\":\"ndv,d,f\",\"firstTrip\":\"mfdkng\"},\"source\":\"anniversary-occasions\"}','2025-11-17 12:35:33'),
(3,1,'recipient_selection','{\"recipient\":\"Girlfriend\"}','2025-11-28 19:19:03'),
(4,1,'recipient_selection','{\"recipient\":\"For Her\"}','2025-11-28 19:19:06'),
(5,1,'recipient_selection','{\"recipient\":\"Girlfriend\"}','2025-11-28 20:13:46'),
(6,1,'recipient_selection','{\"recipient\":\"Friends\"}','2025-12-02 06:32:41'),
(7,1,'recipient_selection','{\"recipient\":\"Friends\"}','2025-12-02 07:16:01'),
(8,1,'recipient_selection','{\"recipient\":\"Mother\"}','2025-12-02 07:16:02'),
(9,1,'recipient_selection','{\"recipient\":\"Girlfriend\"}','2025-12-02 10:16:54');
/*!40000 ALTER TABLE `user_activity_logs` ENABLE KEYS */;
commit;

--
-- Table structure for table `user_admin_state`
--

DROP TABLE IF EXISTS `user_admin_state`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_admin_state` (
  `user_id` bigint(20) unsigned NOT NULL,
  `status` enum('active','inactive','blocked') NOT NULL DEFAULT 'active',
  `is_online` tinyint(1) NOT NULL DEFAULT 0,
  `device_type` varchar(64) DEFAULT NULL,
  `location_city` varchar(128) DEFAULT NULL,
  `location_state` varchar(128) DEFAULT NULL,
  `last_seen_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`),
  CONSTRAINT `user_admin_state_user_fk` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_admin_state`
--

/*!40000 ALTER TABLE `user_admin_state` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `user_admin_state` ENABLE KEYS */;
commit;

--
-- Table structure for table `user_otps`
--

DROP TABLE IF EXISTS `user_otps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_otps` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `mobile_no` varchar(20) NOT NULL,
  `otp_hash` varchar(128) NOT NULL,
  `expires_at` datetime NOT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `mobile_no` (`mobile_no`)
) ENGINE=InnoDB AUTO_INCREMENT=53 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_otps`
--

/*!40000 ALTER TABLE `user_otps` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `user_otps` ENABLE KEYS */;
commit;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

/*!40000 ALTER TABLE `users` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
commit;

--
-- Table structure for table `webhooks`
--

DROP TABLE IF EXISTS `webhooks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `webhooks` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `endpoint_url` text DEFAULT NULL,
  `secret` text DEFAULT NULL,
  `events` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`events`)),
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webhooks`
--

/*!40000 ALTER TABLE `webhooks` DISABLE KEYS */;
set autocommit=0;
/*!40000 ALTER TABLE `webhooks` ENABLE KEYS */;
commit;

--
-- Dumping routines for database 'u308775109_album_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

-- Dump completed on 2025-12-02 23:30:03
