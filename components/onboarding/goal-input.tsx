'use client'

import { useState } from 'react'

interface GoalInputProps {
  initialGoal?: string
  onSubmit: (goal: string) => void
  onBack: () => void
}

export function GoalInput({ initialGoal = '', onSubmit, onBack }: GoalInputProps) {
  const [goal, setGoal] = useState(initialGoal)

  const handleSubmit = () => {
    if (goal.trim()) {
      onSubmit(goal.trim())
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 gap-12">
      <div className="text-center">
        <h1 className="text-3xl font-light tracking-wide text-white mb-2">
          YOUR GOAL
        </h1>
        <p className="text-lg text-white/70 font-light">
          Why are you learning?
        </p>
      </div>

      <div className="w-full max-w-md">
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="I want to learn because..."
          className="w-full h-40 p-6 bg-transparent border-2 border-white/30 text-white text-xl font-light placeholder:text-white/30 focus:border-white focus:outline-none resize-none touch-manipulation"
          autoFocus
        />
      </div>

      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-8 py-5 text-lg font-light tracking-wider border-2 border-white/30 text-white/70 hover:border-white hover:text-white transition-all touch-manipulation"
        >
          BACK
        </button>
        <button
          onClick={handleSubmit}
          disabled={!goal.trim()}
          className={`px-12 py-5 text-lg font-light tracking-wider transition-all touch-manipulation ${
            goal.trim()
              ? 'bg-white text-black hover:bg-white/90'
              : 'bg-white/20 text-white/40 cursor-not-allowed'
          }`}
        >
          CONTINUE
        </button>
      </div>
    </div>
  )
}
