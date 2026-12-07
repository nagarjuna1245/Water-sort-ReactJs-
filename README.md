
<div align="center">

# 💧 Water Sort Puzzle

### Sort the Colors. Solve the Puzzle. Enjoy the Game!

An interactive color-sorting puzzle game featuring animated liquid pouring, progressive levels, daily rewards, achievements, and customizable gameplay.

<a href="https://water-sort-reactjs-main.vercel.app/">
  <img src="https://img.shields.io/badge/🎮_Play_Game-Live_Demo-7c3aed?style=for-the-badge&logo=vercel&logoColor=white" alt="Play Live Demo" />
</a>

---

## 📖 About the Project

Water Sort Puzzle is an interactive puzzle game where players sort colored liquids into separate bottles until each bottle contains a single color.

The game combines engaging puzzle mechanics, animated interactions, dynamic level generation, and player progression to create an enjoyable gaming experience.

## 📸 Game Screenshots

<p align="center">
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110613.png" width="180" alt="Home Screen" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110625.png" width="180" alt="Level Selection" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110720.png" width="180" alt="Gameplay" />
</p>

<p align="center">
  <b>🏠 Home Screen</b>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <b>🎯 Level Selection</b>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <b>🧪 Gameplay</b>
</p>

<br/>

<p align="center">
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110845.png" width="180" alt="Settings" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./player-profile.png" width="180" alt="Player Profile" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110745.png" width="180" alt="Shop" />
</p>

<p align="center">
  <b>⚙️ Settings</b>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <b>👤 Player Profile</b>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <b>🎁 Shop</b>
</p>

---

## ✨ Features

### 🧪 Interactive Gameplay

- Classic color-sorting puzzle mechanics.
- Animated liquid pouring and bottle tilting.
- Automatic move validation.
- Dynamic liquid transfer.
- Undo and restart functionality.
- Hint system and additional tube options.
- Move counter and best-move tracking.
- Automatic puzzle completion detection.

### 🎯 Levels & Progression

- Normal and Hard difficulty modes.
- Dynamic puzzle generation.
- Progressive level unlocking.
- Increasing puzzle complexity.
- Level completion tracking.
- Star ratings and gameplay rewards.

### 🏆 Player Achievements

- Player statistics and win tracking.
- Achievement progression.
- Hint and undo usage statistics.
- Best-move records.
- Daily streak tracking.
- Coin collection and rewards.

### 🎁 Daily Rewards & Challenges

- Daily challenge system.
- Daily reward claiming.
- Progress tracking.
- Streak-based rewards.
- Date-based challenge resets.

### 🎨 Customization

- Selectable game themes.
- Customizable bottles and tubes.
- Unlockable items.
- In-game coin system.
- Personalized gameplay appearance.

### 🔊 Audio & Interaction

- Pouring and dropping sound effects.
- Victory and tap sounds.
- Background music.
- Sound and music controls.
- Optional vibration or haptic feedback where supported.

### 💾 Persistent Progress

Player progress is saved using browser `localStorage`, including:

- Coins and unlocked levels.
- Completed levels and achievements.
- Selected themes.
- Gameplay statistics.
- Daily rewards.
- Audio preferences.

---

## 🧠 Game Logic

The puzzle engine manages the rules and state of the game independently of the visual interface.

### Puzzle Rules

Each bottle has a maximum capacity of **four liquid units**.

A valid pour requires:

1. The source bottle must contain liquid.
2. The destination bottle must have available space.
3. The destination must be empty or have the same color at the top.
4. Only the available matching top-color units are transferred.
5. The game checks whether the puzzle is complete after each valid move.

### Core Logic

- Move validation.
- Liquid transfer calculations.
- Bottle capacity management.
- Consecutive-color detection.
- Completed-bottle detection.
- Puzzle completion detection.
- Hint generation.

---

## 🖥️ Game Screens

The application includes multiple screens designed for different gameplay activities.

| Screen | Description |
|:---|:---|
| 🏠 Home | Main menu and game navigation |
| 📘 Instructions | Learn the puzzle rules |
| 🎯 Level Selection | Choose available levels |
| 🧪 Gameplay | Sort colored liquids |
| 🏆 Level Complete | View results and rewards |
| 🎁 Daily Rewards | Claim daily bonuses |
| 🎯 Daily Challenges | Complete daily objectives |
| 🛍️ Bottle Shop | Customize bottles |
| 🎨 Tube Shop | Unlock tube styles |
| 👤 Player Profile | View gameplay statistics |
| ⚙️ Settings | Configure game preferences |

---

## 📱 Responsive Design

The game is designed around a mobile-game experience while also supporting desktop browsers.

The gameplay layout adapts to different screen sizes and puzzle configurations by adjusting bottle dimensions, row arrangements, spacing, and board dimensions.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|:---|:---|
| React JS | Component-based UI development |
| JavaScript | Game logic and interactions |
| HTML5 | Application structure |
| CSS3 | Styling, animations and responsive design |
| Vercel | Application deployment |
| Git & GitHub | Version control and source code management |

---

## 🚀 Run Locally

### 1. Clone the Repository

```bash
git clone https://github.com/nagarjuna1245/Water-sort-ReactJs-.git
```

### 2. Navigate to the Project Directory

```bash
cd Water-sort-ReactJs-
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal to play the game.

---

## 🔮 Future Improvements

- Cloud-based player accounts and save synchronization.
- Global leaderboards.
- Multiplayer puzzle challenges.
- Additional difficulty modes and themes.
- Expanded achievements and rewards.
- Enhanced puzzle-generation algorithms.
- Mobile application deployment.
- Push notifications and gameplay analytics.

---

## 🌐 Live Demo

<div align="center">

### Ready to Challenge Your Brain? 🧠

<a href="https://water-sort-reactjs-main.vercel.app/">
  <img src="https://img.shields.io/badge/🎮_PLAY_NOW-Water_Sort_Puzzle-7c3aed?style=for-the-badge&logo=vercel&logoColor=white" alt="Play Water Sort Puzzle" />
</a>

</div>

---

## 👨‍💻 Developer

<div align="center">

### Venkata Nagarjuna Kotha

Full Stack Developer | React JS | JavaScript

<a href="https://github.com/nagarjuna1245">
  <img src="https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github&logoColor=white" />
</a>

<a href="https://www.linkedin.com/in/nagarjuna-kotha/">
  <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" />
</a>

<a href="mailto:nagarjunakotha378@gmail.com">
  <img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" />
</a>

<br/><br/>

⭐ If you like this project, consider giving it a star!

**Built with ❤️ using React JS**

</div>

</div>
