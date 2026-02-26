"use client"

import { useState } from "react"
import { SequencesList } from "./sequences-list"
import { SequenceBuilder } from "./sequence-builder"

export function EmailSequences() {
  const [view, setView] = useState<"list" | "builder">("list")
  const [activeSequenceId, setActiveSequenceId] = useState<string | null>(null)

  const openBuilder = (id: string | null) => {
    setActiveSequenceId(id)
    setView("builder")
  }

  const backToList = () => {
    setView("list")
    setActiveSequenceId(null)
  }

  if (view === "builder") {
    return <SequenceBuilder key={activeSequenceId || "new"} sequenceId={activeSequenceId} onBack={backToList} />
  }

  return <SequencesList onOpenBuilder={openBuilder} />
}
