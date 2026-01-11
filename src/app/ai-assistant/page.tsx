"use client"

import { useState, useEffect, useRef } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Bot, Send, Shield } from "lucide-react"

function AIAssistantPage() {
  const { toast } = useToast()
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (conversationId) {
      fetchMessages()
    }
  }, [conversationId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const fetchMessages = async () => {
    if (!conversationId) return

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch(`/api/ai/chat?conversationId=${conversationId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
      }
    } catch (error) {
      console.error("Error fetching messages:", error)
    }
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput("")
    setIsLoading(true)

    // Add user message to UI immediately
    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMessage, id: Date.now().toString() },
    ])

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          conversationId,
          message: userMessage,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setConversationId(data.conversationId)

        // Add AI response
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.response,
            isDoctorVerified: data.verifiedAnswer !== null,
            id: Date.now().toString() + 1,
          },
        ])

        if (data.verifiedAnswer) {
          toast({
            title: "Doctor-Verified Answer Available",
            description: "This response has been verified by a healthcare professional.",
          })
        }
      } else {
        throw new Error("Failed to get AI response")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">AI Health Assistant</h1>
          <p className="text-muted-foreground text-lg">
            Get personalized health guidance and support
          </p>
        </div>

        <Card className="border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg h-[600px] flex flex-col">
          <CardHeader className="border-b">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-rose-600" />
              <CardTitle>Chat with HerCare AI</CardTitle>
            </div>
            <CardDescription>
              I can provide general wellness guidance. For medical concerns, please consult a
              healthcare provider.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-0">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <Bot className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-2">
                    Hi! I'm your AI health assistant. How can I help you today?
                  </p>
                  <p className="text-xs text-muted-foreground">
                    I provide general wellness guidance. For medical concerns, please consult a
                    healthcare provider.
                  </p>
                </div>
              )}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-lavender-50 border border-lavender-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.isDoctorVerified && (
                      <div className="flex items-center gap-1 mt-2 text-xs opacity-80">
                        <Shield className="h-3 w-3" />
                        <span>Doctor-verified</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-lavender-50 border border-lavender-200 rounded-lg p-3">
                    <p className="text-muted-foreground">Thinking...</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSend} className="border-t p-4">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask me anything about your health..."
                  disabled={isLoading}
                />
                <Button type="submit" disabled={isLoading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function AIAssistantPageWrapper() {
  return (
    <ProtectedRoute>
      <AIAssistantPage />
    </ProtectedRoute>
  )
}
