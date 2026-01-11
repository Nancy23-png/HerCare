# HerCare - Women's Health, Safety & Wellness Platform

> A deeply personal, beautiful, calming, and intelligent platform supporting women's hormonal health, PCOS, fitness, mental health, postpartum care, and personal safety.

## 🎯 Vision

HerCare is a production-grade FemTech platform designed to meet modern engineering standards while providing exceptional UI/UX for female users. The platform emphasizes strong privacy & security and high emotional engagement & retention.

## ✨ Key Features

### Core Modules
- **Authentication & Profile**: Secure auth, health profiles, privacy controls
- **Cycle & Hormonal Health**: Period tracking, cycle prediction, symptom logging
- **PCOS & Chronic Conditions**: Symptom tracking, flare-up management, medication reminders
- **Fitness & Nutrition**: Cycle-phase aware workouts, nutrition guidance
- **Postpartum & Mental Health**: Recovery tracking, PPD risk assessment, mood journaling
- **Safety & Emergency**: SOS system, GPS sharing, silent alerts
- **Community & AI**: Anonymous support, AI health assistant, moderated discussions
- **Monetization**: Free and Premium tiers with feature gating

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui + Radix UI
- **Icons**: Lucide React
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod

### Backend
- **Runtime**: Node.js + Express
- **Database**: PostgreSQL (Docker)
- **Authentication**: JWT (access + refresh tokens)
- **Encryption**: End-to-end encryption for sensitive health data
- **AI**: LLM APIs for health assistant

### DevOps
- **Containerization**: Docker
- **CI/CD**: GitHub Actions
- **Code Quality**: ESLint + Prettier
- **Git Hooks**: Husky + lint-staged

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm 9+
- Docker and Docker Compose
- PostgreSQL (or use Docker)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd HerCare
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start PostgreSQL with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**
   ```bash
   npm run db:migrate
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

7. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
HerCare/
├── src/
│   ├── app/              # Next.js App Router pages
│   ├── components/       # React components
│   │   ├── ui/          # shadcn/ui components
│   │   └── ...
│   ├── lib/             # Utilities and helpers
│   ├── hooks/           # Custom React hooks
│   ├── types/           # TypeScript type definitions
│   └── utils/           # Utility functions
├── docs/                # Documentation
├── public/              # Static assets
├── docker-compose.yml   # Docker configuration
└── ...
```

## 🎨 Design Philosophy

HerCare follows modern FemTech & wellness product standards (2024–2025), inspired by:
- Apple Health (clarity, simplicity)
- Headspace (calm, reassuring)
- Flo & Clue (cycle tracking excellence)
- Linear (layout discipline)
- Stripe (clarity)

### Visual Style
- Soft, pastel, feminine but inclusive color palette
- Calm gradients (no harsh colors)
- Rounded cards, gentle shadows
- Generous spacing (8px system)
- Clear typography hierarchy
- Minimal but emotionally warm UI

## 🔒 Security & Privacy

- **HIPAA/GDPR-ready** data modeling
- **End-to-end encryption** for sensitive health data
- **Role-based access control**
- **Rate limiting** on API endpoints
- **Secure headers** (HSTS, XSS protection, etc.)
- **Anonymous mode** for privacy-conscious users

## 📊 Database Schema

Key entities:
- `User` - User accounts and authentication
- `HealthProfile` - Health information and conditions
- `CycleLog` - Menstrual cycle tracking
- `SymptomLog` - Daily symptom tracking
- `PCOSLog` - PCOS-specific tracking
- `MoodLog` - Mental health tracking
- `FitnessLog` - Workout and activity logs
- `SOSLog` - Emergency and safety logs
- `CommunityPost` - Community discussions
- `Subscription` - User subscriptions

## 🧪 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run type-check` - Run TypeScript type checking

### Code Quality

- **ESLint**: Code linting with TypeScript support
- **Prettier**: Code formatting
- **Husky**: Git hooks for pre-commit checks
- **lint-staged**: Run linters on staged files

## 📈 Implementation Status

### ✅ All Phases Complete!

**Phase 0**: Product & Tech Foundation ✅  
**Phase 1**: Authentication & Profile ✅  
**Phase 2**: Cycle & Hormonal Health ✅  
**Phase 3**: PCOS & Chronic Conditions ✅  
**Phase 4**: Cycle-Based Fitness & Nutrition ✅  
**Phase 5**: Postpartum & Mental Health ✅  
**Phase 6**: Women Safety & Emergency ✅  
**Phase 7**: Community & AI Assistant ✅  
**Phase 8**: Monetization ✅  
**Phase 9**: Admin Dashboard ✅  
**Phase 10**: Testing & Deployment ✅  

See `docs/FINAL_SUMMARY.md` and `PROJECT_STATUS.md` for complete details.

## 🤝 Contributing

This is a production-grade application. Contributions should:
- Follow the established code style
- Include tests where applicable
- Update documentation
- Maintain security and privacy standards

## 📄 License

[Add your license here]

## 🙏 Acknowledgments

Built with care for women's health and wellness.

---

**Note**: This is a production-ready application, not a demo. All features are designed for real-world use with proper security, privacy, and scalability considerations.
