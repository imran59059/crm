"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, Save, X, Layers } from "lucide-react"
import { cn } from "@/lib/utils"
import { pipelinesApi, type Pipeline, type PipelineStage } from "@/lib/api/deals"
import { toast } from "sonner"

export function StagesView() {
    const [pipelines, setPipelines] = useState<Pipeline[]>([])
    const [selectedPipeline, setSelectedPipeline] = useState<string | null>(null)
    const [stages, setStages] = useState<PipelineStage[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const [editingStage, setEditingStage] = useState<string | null>(null)
    const [editName, setEditName] = useState("")
    const [editPosition, setEditPosition] = useState("")
    const [editWinProb, setEditWinProb] = useState("")
    const [showAddModal, setShowAddModal] = useState(false)
    const [newStageName, setNewStageName] = useState("")
    const [newStagePosition, setNewStagePosition] = useState("")
    const [newStageWinProb, setNewStageWinProb] = useState("")

    useEffect(() => {
        loadPipelines()
    }, [])

    useEffect(() => {
        if (selectedPipeline) {
            const pipeline = pipelines.find(p => p.id === selectedPipeline)
            if (pipeline) {
                setStages(pipeline.stages)
            }
        }
    }, [selectedPipeline, pipelines])

    const loadPipelines = async () => {
        setIsLoading(true)
        try {
            const response = await pipelinesApi.getAll()
            if (response.success && response.data.length > 0) {
                setPipelines(response.data)
                const defaultPipeline = response.data.find(p => p.is_default) || response.data[0]
                setSelectedPipeline(defaultPipeline.id)
            }
        } catch (error) {
            console.error('Failed to load pipelines:', error)
            toast.error('Failed to load pipelines')
        } finally {
            setIsLoading(false)
        }
    }

    const handleAddStage = async () => {
        if (!newStageName.trim()) {
            toast.error("Please enter a stage name")
            return
        }

        if (!selectedPipeline) {
            toast.error("No pipeline selected")
            return
        }

        try {
            const response = await pipelinesApi.createStage(selectedPipeline, {
                name: newStageName,
                position: newStagePosition ? parseInt(newStagePosition) : undefined,
                win_probability: newStageWinProb ? parseInt(newStageWinProb) : undefined,
            })

            if (response.success) {
                toast.success('Stage created successfully')
                setShowAddModal(false)
                setNewStageName("")
                setNewStagePosition("")
                setNewStageWinProb("")
                loadPipelines()
            }
        } catch (error) {
            console.error('Failed to create stage:', error)
            toast.error('Failed to create stage')
        }
    }

    const handleEditStage = async (stageId: string) => {
        if (!editName.trim()) {
            toast.error("Stage name cannot be empty")
            return
        }

        try {
            const updateData: { name?: string; position?: number; win_probability?: number } = {}

            if (editName.trim()) updateData.name = editName
            if (editPosition.trim()) updateData.position = parseInt(editPosition)
            if (editWinProb.trim()) updateData.win_probability = parseInt(editWinProb)

            await pipelinesApi.updateStage(stageId, updateData)
            toast.success('Stage updated successfully')
            setEditingStage(null)
            setEditName("")
            setEditPosition("")
            setEditWinProb("")
            loadPipelines()
        } catch (error) {
            console.error('Failed to update stage:', error)
            toast.error('Failed to update stage')
        }
    }

    const handleDeleteStage = async (stageId: string, stageName: string) => {
        if (!confirm(`Are you sure you want to delete the stage "${stageName}"? This action cannot be undone.`)) {
            return
        }

        try {
            await pipelinesApi.deleteStage(stageId)
            toast.success('Stage deleted successfully')
            loadPipelines()
        } catch (error: any) {
            console.error('Failed to delete stage:', error)
            const errorMessage = error?.response?.data?.message || 'Failed to delete stage'
            toast.error(errorMessage)
        }
    }

    const filteredStages = stages.filter((stage) =>
        stage.name.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const getWinProbabilityColor = (prob?: number) => {
        if (!prob) return "bg-gray-100 text-gray-800"
        if (prob >= 75) return "bg-green-100 text-green-800"
        if (prob >= 50) return "bg-blue-100 text-blue-800"
        if (prob >= 25) return "bg-yellow-100 text-yellow-800"
        return "bg-red-100 text-red-800"
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading stages...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="border-b border-border p-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Pipeline Stages</h1>
                        <p className="text-sm text-muted-foreground mt-1">{stages.length} stages</p>
                    </div>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
                    >
                        <Plus size={18} />
                        Add Stage
                    </button>
                </div>

                {/* Pipeline Selector and Search */}
                <div className="flex gap-3">
                    <select
                        value={selectedPipeline || ""}
                        onChange={(e) => setSelectedPipeline(e.target.value)}
                        className="px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {pipelines.map((pipeline) => (
                            <option key={pipeline.id} value={pipeline.id}>
                                {pipeline.name} {pipeline.is_default && "(Default)"}
                            </option>
                        ))}
                    </select>

                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search stages..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>
            </div>

            {/* Stages Table */}
            <div className="flex-1 overflow-auto">
                <table className="w-full">
                    <thead className="bg-muted border-b border-border sticky top-0">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                Position
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                Stage Name
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                Win Probability
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStages.map((stage) => (
                            <tr
                                key={stage.id}
                                className="border-b border-border hover:bg-muted/50 transition-colors"
                            >
                                <td className="px-6 py-4">
                                    {editingStage === stage.id ? (
                                        <input
                                            type="number"
                                            value={editPosition}
                                            onChange={(e) => setEditPosition(e.target.value)}
                                            className="w-20 px-3 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder={String(stage.position + 1)}
                                            min="0"
                                        />
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <Layers size={16} className="text-muted-foreground" />
                                            <span className="font-medium text-foreground">{stage.position + 1}</span>
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    {editingStage === stage.id ? (
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="px-3 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            autoFocus
                                        />
                                    ) : (
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                                                {stage.name.substring(0, 2).toUpperCase()}
                                            </div>
                                            <span className="font-medium text-foreground">{stage.name}</span>
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    {editingStage === stage.id ? (
                                        <input
                                            type="number"
                                            value={editWinProb}
                                            onChange={(e) => setEditWinProb(e.target.value)}
                                            className="w-20 px-3 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder={String(stage.winProbability || 0)}
                                            min="0"
                                            max="100"
                                        />
                                    ) : (
                                        <span
                                            className={cn(
                                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                                                getWinProbabilityColor(stage.winProbability)
                                            )}
                                        >
                                            {stage.winProbability || 0}%
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    {editingStage === stage.id ? (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => handleEditStage(stage.id)}
                                                className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                title="Save"
                                            >
                                                <Save size={18} />
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingStage(null)
                                                    setEditName("")
                                                    setEditPosition("")
                                                    setEditWinProb("")
                                                }}
                                                className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                title="Cancel"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => {
                                                    setEditingStage(stage.id)
                                                    setEditName(stage.name)
                                                    setEditPosition(String(stage.position))
                                                    setEditWinProb(String(stage.winProbability || 0))
                                                }}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                title="Edit"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteStage(stage.id, stage.name)}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {filteredStages.length === 0 && (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        <p>No stages found. Try adjusting your search or add a new stage.</p>
                    </div>
                )}
            </div>

            {/* Add Stage Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-card rounded-lg border border-border p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4 text-foreground">Add New Stage</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-foreground">Stage Name *</label>
                                <input
                                    type="text"
                                    value={newStageName}
                                    onChange={(e) => setNewStageName(e.target.value)}
                                    className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Enter stage name"
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium text-foreground">Position (Optional)</label>
                                <input
                                    type="number"
                                    value={newStagePosition}
                                    onChange={(e) => setNewStagePosition(e.target.value)}
                                    className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="Auto-assigned if not specified"
                                    min="0"
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium text-foreground">Win Probability % (Optional)</label>
                                <input
                                    type="number"
                                    value={newStageWinProb}
                                    onChange={(e) => setNewStageWinProb(e.target.value)}
                                    className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="0-100"
                                    min="0"
                                    max="100"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowAddModal(false)
                                    setNewStageName("")
                                    setNewStagePosition("")
                                    setNewStageWinProb("")
                                }}
                                className="flex-1 px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddStage}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                                Add Stage
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
