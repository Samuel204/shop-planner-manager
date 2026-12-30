# Shop Planner

A personal purchase planner that helps you spend deliberately. Instead of buying on impulse, you schedule purchases across the next 12 months, limit how many you can make each month, and keep a backlog of ideas for later.

> The user interface is currently in Italian (the app title is **"Registro Acquisti"**).

## Features

- **12-month board**: plan purchases month by month, with a rolling window starting from the current month.
- **Monthly cap**: set the maximum number of purchases per month (default: 3). A full month cannot accept new items.
- **Ideas backlog**: save products you might want to buy, with no date or price yet. Ideas can be single products or grouped lists with several links.
- **Installments**: split a purchase across several consecutive months. The app creates one entry per month and checks that every month has room.
- **Item details**: price, service or store, day of the month, link, and a private flag.
- **Totals**: see the planned total for each month and for the whole year, plus how often each service is used.
- **Automatic cleanup**: purchased items from past months are removed, and unpurchased items from past months return to the backlog.
- **Mobile friendly**: page-by-page navigation with swipe gestures and a bottom navigation bar.
- **Optional cloud sync**: sync your data across devices through a private GitHub Gist.

## Tech Stack

- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) with [`@vitejs/plugin-react`](https://github.com/vitejs/vite-plugin-react)
- [ESLint](https://eslint.org/) with `typescript-eslint`, `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh`

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (a current LTS version is recommended)
- npm

### Installation
