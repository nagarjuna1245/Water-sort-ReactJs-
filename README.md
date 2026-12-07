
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
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110613.png" width="180" alt="Home Screen">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110625.png" width="180" alt="Level Selection">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110720.png" width="180" alt="Gameplay">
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
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110845.png" width="180" alt="Settings">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./player-profile.png" width="180" alt="Player Profile">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="./src/assets/Screenshots/Screenshot%202026-11-17%20110745.png" width="180" alt="Shop">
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

<p align="center">
Classic color-sorting puzzle mechanics.<br/>
Animated liquid pouring and bottle tilting.<br/>
Automatic move validation.<br/>
Dynamic liquid transfer.<br/>
Undo and restart functionality.<br/>
Hint system and additional tube options.<br/>
Move counter and best-move tracking.<br/>
Automatic puzzle completion detection.
</p>

### 🎯 Levels & Progression

<p align="center">
Normal and Hard difficulty modes.<br/>
Dynamic puzzle generation.<br/>
Progressive level unlocking.<br/>
Increasing puzzle complexity.<br/>
Level completion tracking.<br/>
Star ratings and gameplay rewards.
</p>

### 🏆 Player Achievements

<p align="center">
Player statistics and win tracking.<br/>
Achievement progression.<br/>
Hint and undo usage statistics.<br/>
Best-move records.<br/>
Daily streak tracking.<br/>
Coin collection and rewards.
</p>

### 🎁 Daily Rewards & Challenges

<p align="center">
Daily challenge system.<br/>
Daily reward claiming.<br/>
Progress tracking.<br/>
Streak-based rewards.<br/>
Date-based challenge resets.
</p>

### 🎨 Customization

<p align="center">
Selectable game themes.<br/>
Customizable bottles and tubes.<br/>
Unlockable items.<br/>
In-game coin system.<br/>
Personalized gameplay appearance.
</p>

### 🔊 Audio & Interaction

<p align="center">
Pouring and dropping sound effects.<br/>
Victory and tap sounds.<br/>
Background music.<br/>
Sound and music controls.<br/>
Optional vibration or haptic feedback where supported.
</p>

### 💾 Persistent Progress

Player progress is saved using browser `localStorage`, including coins, unlocked levels, completed levels, achievements, selected themes, gameplay statistics, daily rewards, and audio preferences.

---

## 🧠 Game Logic

The puzzle engine manages the rules and state of the game independently of the visual interface.

### Puzzle Rules

Each bottle has a maximum capacity of **four liquid units**.

<p align="center">
The source bottle must contain liquid.<br/>
The destination bottle must have available space.<br/>
The destination must be empty or have the same color at the top.<br/>
Only the available matching top-color units are transferred.<br/>
The game checks whether the puzzle is complete after each valid move.
</p>

### Core Logic

<p align="center">
Move validation.<br/>
Liquid transfer calculations.<br/>
Bottle capacity management.<br/>
Consecutive-color detection.<br/>
Completed-bottle detection.<br/>
Puzzle completion detection.<br/>
Hint generation.
</p>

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

<p align="center">
Cloud-based player accounts and save synchronization.<br/>
Global leaderboards.<br/>
Multiplayer puzzle challenges.<br/>
Additional difficulty modes and themes.<br/>
Expanded achievements and rewards.<br/>
Enhanced puzzle-generation algorithms.<br/>
Mobile application deployment.<br/>
Push notifications and gameplay analytics.
</p>

---

## 🌐 Live Demo

### Ready to Challenge Your Brain? 🧠

<a href="https://water-sort-reactjs-main.vercel.app/">
  <img src="https://img.shields.io/badge/🎮_PLAY_NOW-Water_Sort_Puzzle-7c3aed?style=for-the-badge&logo=vercel&logoColor=white" alt="Play Water Sort Puzzle" />
</a>

---

## 👨‍💻 Developer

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
