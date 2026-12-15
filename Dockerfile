FROM golang:1.26-alpine AS builder


WORKDIR /

# pre-copy/cache go.mod for pre-downloading dependencies and only redownloading them in subsequent builds if they change
COPY go.mod go.sum ./
RUN go mod download && go mod verify

COPY images ./images
COPY content ./content
COPY internal ./internal
COPY static ./static
COPY templates ./templates
COPY favicon.ico ./favicon.ico
COPY robots.txt ./robots.txt
COPY sitemap.txt ./sitemap.txt
COPY llms.txt ./llms.txt
COPY main.go ./main.go

RUN go build -v -o telpirion_com
ENV GIN_MODE=release
CMD ["./telpirion_com"]
EXPOSE 8080