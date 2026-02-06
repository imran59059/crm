"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, Save, X, ChevronDown, ChevronRight, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import { pipelinesApi, type Pipeline, type PipelineStage } from "@/lib/api/deals"
import { toast } from "sonner"

export function PipelinesView() {
    const [pipelines, setPipelines] = useState<Pipeline[]>([])
    const [expandedPipeline, setExpandedPipeline] = useState<string | null>(null)
    const [searchTerm, setSearchTerm] = useState("")
    const [isLoading, setIsLoading] = useState(true)

    // Pipeline states
    const [showAddPipelineModal, setShowAddPipelineModal] = useState(false)
    const [newPipelineName, setNewPipelineName] = useState("")
    const [editingPipeline, setEditingPipeline] = useState<string | null>(null)
    const [editPipelineName, setEditPipelineName] = useState("")

    // Stage states
    const [showAddStageModal, setShowAddStageModal] = useState(false)
    const [selectedPipelineForStage, setSelectedPipelineForStage] = useState<string | null>(null)
    const [newStageName, setNewStageName] = useState("")
    const [newStagePosition, setNewStagePosition] = useState("")
    const [newStageWinProb, setNewStageWinProb] = useState("")
    const [newStageCategory, setNewStageCategory] = useState("Open")
    const [editingStage, setEditingStage] = useState<string | null>(null)
    const [editStageName, setEditStageName] = useState("")
    const [editStagePosition, setEditStagePosition] = useState("")
    const [editStageWinProb, setEditStageWinProb] = useState("")
    const [editStageCategory, setEditStageCategory] = useState("Open")

    useEffect(() => {
        loadPipelines()
    }, [])

    const loadPipelines = async () => {
        setIsLoading(true)
        try {
            const response = await pipelinesApi.getAll()
            if (response.success) {
                setPipelines(response.data)
                // Auto-expand first pipeline
                if (response.data.length > 0 && !expandedPipeline) {
                    setExpandedPipeline(response.data[0].id)
                }
            }
        } catch (error) {
            console.error('Failed to load pipelines:', error)
            toast.error('Failed to load pipelines')
        } finally {
            setIsLoading(false)
        }
    }

    const handleAddPipeline = async () => {
        if (!newPipelineName.trim()) {
            toast.error("Please enter a pipeline name")
            return
        }

        try {
            const response = await pipelinesApi.createPipeline({
                name: newPipelineName,
                is_default: pipelines.length === 0, // First pipeline is default
            })

            if (response.success) {
                toast.success('Pipeline created successfully')
                setShowAddPipelineModal(false)
                setNewPipelineName("")
                loadPipelines()
            }
        } catch (error) {
            console.error('Failed to create pipeline:', error)
            toast.error('Failed to create pipeline')
        }
    }

    const handleEditPipeline = async (pipelineId: string) => {
        if (!editPipelineName.trim()) {
            toast.error("Pipeline name cannot be empty")
            return
        }

        try {
            await pipelinesApi.updatePipeline(pipelineId, {
                name: editPipelineName
            })
            toast.success('Pipeline updated successfully')
            setEditingPipeline(null)
            setEditPipelineName("")
            loadPipelines()
        } catch (error) {
            console.error('Failed to update pipeline:', error)
            toast.error('Failed to update pipeline')
        }
    }

    const handleSetDefaultPipeline = async (pipelineId: string, pipelineName: string) => {
        try {
            await pipelinesApi.updatePipeline(pipelineId, {
                is_default: true
            })
            toast.success(`"${pipelineName}" set as default pipeline`)
            loadPipelines()
        } catch (error) {
            console.error('Failed to set default pipeline:', error)
            toast.error('Failed to set default pipeline')
        }
    }

    const handleDeletePipeline = async (pipelineId: string, pipelineName: string) => {
        if (!confirm(`Are you sure you want to delete "${pipelineName}"? This will delete all stages and deals in this pipeline.`)) {
            return
        }

        try {
            // Note: You'll need to add deletePipeline API endpoint
            toast.info("Pipeline deletion API not yet implemented")
        } catch (error) {
            console.error('Failed to delete pipeline:', error)
            toast.error('Failed to delete pipeline')
        }
    }

    const handleAddStage = async () => {
        if (!newStageName.trim()) {
            toast.error("Please enter a stage name")
            return
        }

        if (!selectedPipelineForStage) {
            toast.error("No pipeline selected")
            return
        }

        try {
            const response = await pipelinesApi.createStage(selectedPipelineForStage, {
                name: newStageName,
                position: newStagePosition ? parseInt(newStagePosition) : undefined,
                win_probability: newStageWinProb ? parseInt(newStageWinProb) : undefined,
                stage_category: newStageCategory,
            })

            if (response.success) {
                toast.success('Stage created successfully')
                setShowAddStageModal(false)
                setNewStageName("")
                setNewStagePosition("")
                setNewStageWinProb("")
                setNewStageCategory("Open")
                setSelectedPipelineForStage(null)
                loadPipelines()
            }
        } catch (error) {
            console.error('Failed to create stage:', error)
            toast.error('Failed to create stage')
        }
    }

    const handleEditStage = async (stageId: string) => {
        if (!editStageName.trim()) {
            toast.error("Stage name cannot be empty")
            return
        }

        try {
            const updateData: { name?: string; position?: number; win_probability?: number; stage_category?: string } = {}

            if (editStageName.trim()) updateData.name = editStageName
            if (editStagePosition.trim()) updateData.position = parseInt(editStagePosition)
            if (editStageWinProb.trim()) updateData.win_probability = parseInt(editStageWinProb)
            if (editStageCategory.trim()) updateData.stage_category = editStageCategory

            await pipelinesApi.updateStage(stageId, updateData)
            toast.success('Stage updated successfully')
            setEditingStage(null)
            setEditStageName("")
            setEditStagePosition("")
            setEditStageWinProb("")
            setEditStageCategory("Open")
            loadPipelines()
        } catch (error) {
            console.error('Failed to update stage:', error)
            toast.error('Failed to update stage')
        }
    }

    const handleDeleteStage = async (stageId: string, stageName: string) => {
        if (!confirm(`Are you sure you want to delete "${stageName}"?`)) {
            return
        }

        try {
            await pipelinesApi.deleteStage(stageId)
            toast.success('Stage deleted successfully')
            loadPipelines()
        } catch (error: any) {
            const errorMessage = error?.response?.data?.message || 'Failed to delete stage'
            toast.error(errorMessage)
        }
    }

    const filteredPipelines = pipelines.filter((pipeline) =>
        pipeline.name.toLowerCase().includes(searchTerm.toLowerCase())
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
                    <p className="text-muted-foreground">Loading pipelines...</p>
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
                        <h1 className="text-2xl font-bold text-foreground">Pipelines & Stages</h1>
                        <p className="text-sm text-muted-foreground mt-1">{pipelines.length} pipeline(s)</p>
                    </div>
                    <button
                        onClick={() => setShowAddPipelineModal(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
                    >
                        <Plus size={18} />
                        Add Pipeline
                    </button>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input
                        type="text"
                        placeholder="Search pipelines..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            {/* Pipelines List */}
            <div className="flex-1 overflow-auto p-6">
                {filteredPipelines.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                        <p>No pipelines found. Create your first pipeline to get started!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredPipelines.map((pipeline) => (
                            <div key={pipeline.id} className="bg-card border border-border rounded-lg overflow-hidden">
                                {/* Pipeline Header */}
                                <div className="p-4 bg-muted/30 flex items-center justify-between">
                                    <div className="flex items-center gap-3 flex-1">
                                        <button
                                            onClick={() => setExpandedPipeline(expandedPipeline === pipeline.id ? null : pipeline.id)}
                                            className="p-1 hover:bg-muted rounded transition-colors"
                                        >
                                            {expandedPipeline === pipeline.id ? (
                                                <ChevronDown size={20} className="text-foreground" />
                                            ) : (
                                                <ChevronRight size={20} className="text-muted-foreground" />
                                            )}
                                        </button>

                                        {editingPipeline === pipeline.id ? (
                                            <input
                                                type="text"
                                                value={editPipelineName}
                                                onChange={(e) => setEditPipelineName(e.target.value)}
                                                className="px-3 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                autoFocus
                                            />
                                        ) : (
                                            <div>
                                                <h3 className="font-semibold text-foreground flex items-center gap-2">
                                                    {pipeline.name}
                                                    {pipeline.is_default && (
                                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Default</span>
                                                    )}
                                                </h3>
                                                <p className="text-sm text-muted-foreground">{pipeline.stages.length} stages</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {editingPipeline === pipeline.id ? (
                                            <>
                                                <button
                                                    onClick={() => handleEditPipeline(pipeline.id)}
                                                    className="p-2 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                >
                                                    <Save size={16} />
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setEditingPipeline(null)
                                                        setEditPipelineName("")
                                                    }}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => {
                                                        setSelectedPipelineForStage(pipeline.id)
                                                        setShowAddStageModal(true)
                                                    }}
                                                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
                                                >
                                                    <Plus size={14} />
                                                    Add Stage
                                                </button>
                                                {!pipeline.is_default && (
                                                    <button
                                                        onClick={() => handleSetDefaultPipeline(pipeline.id, pipeline.name)}
                                                        className="p-2 text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                                        title="Set as default pipeline"
                                                    >
                                                        <Star size={16} />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => {
                                                        setEditingPipeline(pipeline.id)
                                                        setEditPipelineName(pipeline.name)
                                                    }}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeletePipeline(pipeline.id, pipeline.name)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Stages List */}
                                {expandedPipeline === pipeline.id && (
                                    <div className="p-4">
                                        {pipeline.stages.length === 0 ? (
                                            <p className="text-center text-muted-foreground py-8">No stages yet. Add your first stage!</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {pipeline.stages.map((stage) => (
                                                    <div
                                                        key={stage.id}
                                                        className="flex items-center justify-between p-3 bg-muted/20 rounded-lg hover:bg-muted/40 transition-colors"
                                                    >
                                                        {editingStage === stage.id ? (
                                                            <div className="flex items-center gap-3 flex-1">
                                                                <input
                                                                    type="number"
                                                                    value={editStagePosition}
                                                                    onChange={(e) => setEditStagePosition(e.target.value)}
                                                                    className="w-16 px-2 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    placeholder={String(stage.position)}
                                                                    min="0"
                                                                />
                                                                <input
                                                                    type="text"
                                                                    value={editStageName}
                                                                    onChange={(e) => setEditStageName(e.target.value)}
                                                                    className="flex-1 px-3 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    autoFocus
                                                                />
                                                                <input
                                                                    type="number"
                                                                    value={editStageWinProb}
                                                                    onChange={(e) => setEditStageWinProb(e.target.value)}
                                                                    className="w-20 px-2 py-1 border border-border rounded bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    placeholder={String(stage.winProbability || 0)}
                                                                    min="0"
                                                                    max="100"
                                                                />
                                                                <select
                                                                    value={editStageCategory}
                                                                    onChange={(e) => setEditStageCategory(e.target.value)}
                                                                    className="px-2 py-1 border border-border rounded bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                >
                                                                    <option value="Open">Open</option>
                                                                    <option value="Closed Won">Closed Won</option>
                                                                    <option value="Closed Lost">Closed Lost</option>
                                                                </select>
                                                                <button
                                                                    onClick={() => handleEditStage(stage.id)}
                                                                    className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                                >
                                                                    <Save size={16} />
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setEditingStage(null)
                                                                        setEditStageName("")
                                                                        setEditStagePosition("")
                                                                        setEditStageWinProb("")
                                                                    }}
                                                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                                >
                                                                    <X size={16} />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className="flex items-center gap-4">
                                                                    <span className="text-sm font-medium text-muted-foreground w-8">#{stage.position + 1}</span>
                                                                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                                                                        {stage.name.substring(0, 2).toUpperCase()}
                                                                    </div>
                                                                    <span className="font-medium text-foreground">{stage.name}</span>
                                                                </div>
                                                                <div className="flex items-center gap-3">
                                                                    <span
                                                                        className={cn(
                                                                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                                                                            getWinProbabilityColor(stage.winProbability)
                                                                        )}
                                                                    >
                                                                        {stage.winProbability || 0}% Win
                                                                    </span>
                                                                    <span className={cn(
                                                                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase border",
                                                                        stage.category === 'Closed Won' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                                                                            stage.category === 'Closed Lost' ? "bg-red-50 text-red-700 border-red-100" :
                                                                                "bg-blue-50 text-blue-700 border-blue-100"
                                                                    )}>
                                                                        {stage.category || 'Open'}
                                                                    </span>
                                                                    <button
                                                                        onClick={() => {
                                                                            setEditingStage(stage.id)
                                                                            setEditStageName(stage.name)
                                                                            setEditStagePosition(String(stage.position))
                                                                            setEditStageWinProb(String(stage.winProbability || 0))
                                                                            setEditStageCategory(stage.category || 'Open')
                                                                        }}
                                                                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                                    >
                                                                        <Edit2 size={14} />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleDeleteStage(stage.id, stage.name)}
                                                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </button>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Add Pipeline Modal */}
            {showAddPipelineModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-card rounded-lg border border-border p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4 text-foreground">Add New Pipeline</h2>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-foreground">Pipeline Name *</label>
                                <input
                                    type="text"
                                    value={newPipelineName}
                                    onChange={(e) => setNewPipelineName(e.target.value)}
                                    className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="e.g., Sales Pipeline"
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowAddPipelineModal(false)
                                    setNewPipelineName("")
                                }}
                                className="flex-1 px-4 py-2 border border-border rounded-lg text-foreground hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddPipeline}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                                Add Pipeline
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Stage Modal */}
            {showAddStageModal && (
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
                            <div>
                                <label className="text-sm font-medium text-foreground">Stage Category</label>
                                <select
                                    value={newStageCategory}
                                    onChange={(e) => setNewStageCategory(e.target.value)}
                                    className="w-full px-3 py-2 border border-border rounded-lg mt-1 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="Open">Open</option>
                                    <option value="Closed Won">Closed Won</option>
                                    <option value="Closed Lost">Closed Lost</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => {
                                    setShowAddStageModal(false)
                                    setNewStageName("")
                                    setNewStagePosition("")
                                    setNewStageWinProb("")
                                    setSelectedPipelineForStage(null)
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
