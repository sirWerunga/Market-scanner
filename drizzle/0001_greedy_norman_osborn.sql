CREATE TABLE `marketComparisons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kalshiMarketId` int,
	`polymarketMarketId` int,
	`similarityScore` varchar(50),
	`priceDifference` varchar(50),
	`arbitrageOpportunity` varchar(50),
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `marketComparisons_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `markets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(255) NOT NULL,
	`platform` enum('kalshi','polymarket') NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`category` varchar(100),
	`tags` text,
	`price` varchar(50),
	`yesBid` varchar(50),
	`yesAsk` varchar(50),
	`outcomePrices` text,
	`volume24h` varchar(50),
	`status` enum('open','closed','settled','paused') DEFAULT 'open',
	`expirationTime` timestamp,
	`openInterest` varchar(50),
	`lastUpdated` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `markets_id` PRIMARY KEY(`id`),
	CONSTRAINT `markets_externalId_unique` UNIQUE(`externalId`)
);
