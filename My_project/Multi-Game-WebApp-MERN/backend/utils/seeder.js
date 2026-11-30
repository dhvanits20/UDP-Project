const mongoose = require('mongoose');
const Category = require('../models/Category');
const Game = require('../models/Game');
const User = require('../models/User');
const Reward = require('../models/Reward');
const Achievement = require('../models/Achievement');
const NewsPost = require('../models/NewsPost');

const seedDatabase = async () => {
  try {
    const categoryCount = await Category.countDocuments();
    if (categoryCount === 0) {
      console.log('Seeding initial data...');
      
      // Create Categories
      const catStrategy = await Category.create({ name: 'Strategy', slug: 'strategy' });
      const catBoard = await Category.create({ name: 'Board Games', slug: 'board-games' });
      const catAction = await Category.create({ name: 'Action', slug: 'action' });
      
      // Create Games
      await Game.create({
        title: 'Tic Tac Toe',
        category_id: catStrategy._id,
        description: 'Enjoy the classic Tic Tac Toe game right in your browser. Play against a friend locally or challenge our AI. Perfect for a quick break!',
        image_url: '/assets/img/games/screenshot_tictactoe.png',
        status: 'public'
      });

      await Game.create({
        title: 'Chess',
        category_id: catBoard._id,
        description: 'Play a full game of classic Chess against a smart AI. Put your strategy skills to the test!',
        image_url: '/assets/img/games/OIP.jpg',
        status: 'public'
      });

      console.log('Initial categories and games seeded successfully!');
    }

    // Ensure Admin User always exists
    const adminExists = await User.findOne({ email: 'admin@endgame.com' });
    if (!adminExists) {
      await User.create({
        name: 'Super Admin',
        email: 'admin@endgame.com',
        password: 'password123',
        role: 'admin'
      });
      console.log('Default Admin user created: admin@endgame.com');
    }

    // Ensure Developer User always exists
    const devExists = await User.findOne({ email: 'developer@endgame.com' });
    if (!devExists) {
      await User.create({
        name: 'Pro Developer',
        email: 'developer@endgame.com',
        password: 'password123',
        role: 'developer',
        studio_name: 'ENDGAME Originals',
        specialization: 'HTML5 / JavaScript'
      });
      console.log('Default Developer user created: developer@endgame.com');
    }

    // Seed Rewards Shop items
    if ((await Reward.countDocuments()) === 0) {
      await Reward.insertMany([
        {
          title: 'Neon Gamer Avatar',
          description: 'Glowing violet & cyan ring border around your profile avatar',
          icon: '✨',
          cost: 250,
          reward_type: 'avatar_border'
        },
        {
          title: '2x Coin Booster',
          description: 'Double all coins earned from game scores for 24 hours',
          icon: '⚡',
          cost: 500,
          reward_type: 'coin_booster'
        },
        {
          title: 'VIP Player Badge',
          description: 'Golden VIP crown badge displayed on your profile and game reviews',
          icon: '👑',
          cost: 1000,
          reward_type: 'vip_badge'
        }
      ]);
      console.log('Default Rewards Shop items seeded!');
    }

    // Seed Achievements
    if ((await Achievement.countDocuments()) === 0) {
      await Achievement.insertMany([
        {
          title: 'First Blood',
          description: 'Complete and record your first game score on ENDGAME',
          icon: '🎯',
          criteria_type: 'games_played',
          criteria_value: 1
        },
        {
          title: 'Grandmaster in Training',
          description: 'Play and record a score in Classic Chess',
          icon: '♟️',
          criteria_type: 'chess_played',
          criteria_value: 1
        },
        {
          title: 'Coin Collector',
          description: 'Accumulate 1,000 gaming coins in your wallet',
          icon: '🪙',
          criteria_type: 'coins_earned',
          criteria_value: 1000
        },
        {
          title: 'Top Critic',
          description: 'Post 5 community game reviews',
          icon: '⭐',
          criteria_type: 'reviews_posted',
          criteria_value: 5
        }
      ]);
      console.log('Default Achievements seeded!');
    }

    // Seed Platform News
    if ((await NewsPost.countDocuments()) === 0) {
      await NewsPost.insertMany([
        {
          title: 'ENDGAME Creator Portal & ZIP Publishing Live!',
          category: 'Platform Updates',
          summary: 'Indie creators can now submit HTML5 and WebGL game packages directly from the Developer Studio with automated review tracking.',
          content: 'Our Developer Studio now supports direct .zip game bundle uploads with cover art, trailer links, and instant admin moderation approval. Approved HTML5 games launch directly inside the browser arena with community ratings and coin rewards.',
          image_url: '/assets/img/blog/1.jpg',
          author_name: 'ENDGAME Team'
        },
        {
          title: 'Tactical Chess AI Upgrade & Coin Booster Rewards',
          category: 'Games & Strategy',
          summary: 'Challenge three difficulty levels in Classic Chess and redeem your earned Gamer Coins in the new Rewards Shop.',
          content: 'Classic Chess now features Casual, Tactical, and Smart AI modes plus full pawn promotion and side selection. Every match, high score, and verified review earns Gamer Coins you can spend on the Neon Avatar Border, 24h 2x Coin Boosters, and the VIP Player Crown.',
          image_url: '/assets/img/blog/2.jpg',
          author_name: 'ENDGAME Team'
        },
        {
          title: 'Global Leaderboards & Verified Achievements Launch',
          category: 'Community',
          summary: 'Compete across Strategy, Board, and Action titles to climb the global scoreboard and unlock platform badges.',
          content: 'Every score recorded on Tic-Tac-Toe, Chess, and community-submitted HTML5 games feeds directly into the ENDGAME Global Leaderboard. Unlock milestones like First Blood, Grandmaster in Training, and Top Critic automatically as you play.',
          image_url: '/assets/img/blog/3.jpg',
          author_name: 'ENDGAME Team'
        }
      ]);
      console.log('Default Platform News seeded!');
    }
  } catch (error) {
    console.error('Error seeding data:', error);
  }
};

module.exports = seedDatabase;
