# --- Étape de Build ---
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Optimisation du cache : on restaure les projets avant de copier tout le code
COPY ["backend/Seeg.Api/Seeg.Api.csproj", "Seeg.Api/"]
COPY ["backend/Seeg.Engine/Seeg.Engine.csproj", "Seeg.Engine/"]
RUN dotnet restore "Seeg.Api/Seeg.Api.csproj"

# Copie du reste du code et compilation
COPY backend/ .
COPY sql/ /src/sql/
WORKDIR "/src/Seeg.Api"
RUN dotnet build "Seeg.Api.csproj" -c Release -o /app/build

# --- Étape de Publication ---
FROM build AS publish
RUN dotnet publish "Seeg.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# --- Étape Finale (Runtime) ---
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# Installer Google Chrome Stable depuis le dépôt officiel Google.
# NOTE: On n'utilise PAS 'chromium' d'apt car sur Ubuntu 24.04 (base de aspnet:10.0)
# c'est un stub snap qui ne fonctionne pas dans Docker.
RUN apt-get update && apt-get install -y wget gnupg2 --no-install-recommends \
    && wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor > /usr/share/keyrings/google-chrome.gpg \
    && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list \
    && apt-get update && apt-get install -y \
       google-chrome-stable \
       fonts-freefont-ttf \
       --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Indiquer à l'application où trouver le navigateur
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

COPY --from=publish /app/publish .

# .NET 8+ utilise le port 8080 par défaut pour les images non-root
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "Seeg.Api.dll"]
