package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os/exec"
	"strings"
	"syscall"
)

const port = "9876"

type ResponsePayload struct {
	Status  int    `json:"status"`
	Success bool   `json:"success"`
	UUID    string `json:"uuid"`
	Message string `json:"message"`
}

func getUUIDHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET")
	w.Header().Set("Content-Type", "application/json")

	cmd := exec.Command("powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_ComputerSystemProduct).UUID")
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	out, err := cmd.Output()
	if err != nil {
		w.WriteHeader(http.StatusInternalServerError)
		errorResponse := ResponsePayload{
			Status:  500,
			Success: false,
			UUID:    "",
			Message: "Failed to retrieve UUID",
		}
		json.NewEncoder(w).Encode(errorResponse)
		return
	}

	uuid := strings.TrimSpace(string(out))
	successResponse := ResponsePayload{
		Status:  200,
		Success: true,
		UUID:    uuid,
		Message: "uuid retreved succesfully",
	}
	json.NewEncoder(w).Encode(successResponse)
}

func main() {
	http.HandleFunc("/api/uuid", getUUIDHandler)
	address := "127.0.0.1:" + port
	log.Printf("Agent running invisibly on http://%s\n", address)
	log.Fatal(http.ListenAndServe(address, nil))
}