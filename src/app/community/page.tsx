"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Users, MessageSquare, Plus, Heart } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

function CommunityPage() {
  const { toast } = useToast()
  const [posts, setPosts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchPosts()
  }, [])

  const fetchPosts = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/community/posts", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        setPosts(data.posts || [])
      }
    } catch (error) {
      console.error("Error fetching posts:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Community</h1>
            <p className="text-muted-foreground text-lg">
              Connect, share, and support each other in a safe space
            </p>
          </div>
          <Button asChild>
            <Link href="/community/new">
              <Plus className="h-4 w-4 mr-2" />
              New Post
            </Link>
          </Button>
        </div>

        <div className="grid gap-6">
          {isLoading ? (
            <p className="text-muted-foreground">Loading posts...</p>
          ) : posts.length === 0 ? (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardContent className="py-12 text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No posts yet. Be the first to share!</p>
                <Button asChild>
                  <Link href="/community/new">Create First Post</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <Card key={post.id} className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle>{post.title}</CardTitle>
                      <CardDescription className="mt-1">
                        by {post.isAnonymous ? "Anonymous" : post.authorName || "User"} •{" "}
                        {formatDate(post.createdAt, "relative")}
                        {post.category && ` • ${post.category.replace("_", " ")}`}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 whitespace-pre-wrap">{post.content}</p>
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {post.tags.map((tag: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-1 rounded-full text-xs bg-lavender-100 text-lavender-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <button className="flex items-center gap-1 hover:text-rose-600">
                      <Heart className="h-4 w-4" />
                      {post.upvotes}
                    </button>
                    <button className="flex items-center gap-1 hover:text-lavender-600">
                      <MessageSquare className="h-4 w-4" />
                      {post.commentCount} comments
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default function CommunityPageWrapper() {
  return (
    <ProtectedRoute>
      <CommunityPage />
    </ProtectedRoute>
  )
}
