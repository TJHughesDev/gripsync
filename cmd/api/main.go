package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"

	"github.com/tjhughesdev/gripsync/internal/auth"
	"github.com/tjhughesdev/gripsync/internal/classes"
	"github.com/tjhughesdev/gripsync/internal/gym"
	"github.com/tjhughesdev/gripsync/internal/schedule"

	// "github.com/tjhughesdev/gripsync/internal/users"
	"github.com/tjhughesdev/gripsync/internal/admin"

	"github.com/tjhughesdev/gripsync/internal/database"
)

func main() {
	const port = "8080"

	// 1. Load env
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Error loading .env file")
	}

	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		log.Fatal("couldn't get jwt secret from .env")
	}

	// 2. Connect to DB
	connStr := os.Getenv("DATABASE_URL")
	fmt.Println("Connection String:", connStr)

	dbConn, err := sql.Open("pgx", connStr)
	if err != nil {
		log.Fatal("Could not open db:", err)
	}

	err = dbConn.Ping()
	if err != nil {
		log.Fatal("Could not connect to db:", err)
	}

	queries := database.New(dbConn)
	
	// 4. Router
	mux := http.NewServeMux()

	// auth
	authHandler := auth.NewHandler(queries, secret)
	mux.HandleFunc("POST /auth/register", authHandler.Register)
	mux.HandleFunc("POST /auth/login", authHandler.Login)

	////////////////////
	// gym 
	////////////////////
	gymHandler := gym.NewHandler(queries)
	mux.Handle(
		"POST /gyms/create",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(gymHandler.CreateGym),
		),
	)

	mux.Handle(
		"DELETE /gyms/delete/{gym_id}",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(gymHandler.DeleteGym),
		),
	)

	////////////////////
	// classes
	////////////////////
	classesHandler := classes.NewHandler(queries)
	mux.Handle(
		"POST /gyms/{gym_id}/class-templates/",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(classesHandler.CreateClassTemplate),
		),
	)

	mux.Handle(
		"DELETE /gyms/{gym_id}/class-templates",
		auth.AuthMiddleware(secret)(
			http.HandlerFunc(classesHandler.DeleteClassTemplate),
		),
	)
	

	////////////////////
	// schedule
	////////////////////
	scheduleHandler := schedule.NewHandler(queries)
	mux.Handle(
		"GET /gyms/{gym_id}/schedule",
		http.HandlerFunc(scheduleHandler.GetSchedule),
	)

	// users

	// admin
	adminHandler := admin.NewHandler(queries)
	mux.HandleFunc("POST /admin/reset", adminHandler.Reset)

	
	// 5. Server
	srv := &http.Server{
		Addr:    ":" + port,
		Handler: mux,
	}

	log.Println("server starting on port", port)
	log.Fatal(srv.ListenAndServe())
}