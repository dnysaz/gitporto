
# GitPorto — Create a Portfolio from GitHub

GitPorto is a simple yet powerful automated portfolio platform that transforms your GitHub profile into a professional **X-style (Twitter) Dark Mode** dashboard.

##  Requirements

-   **PHP 8.0+** with `curl` and `pdo_sqlite` extensions.
    
-   **DeepSeek API Key** (Get it at [api.deepseek.com](https://www.google.com/search?q=https://api.deepseek.com "null")).
    

##  Quick Start

1.  **Clone the project**
    
    ```
    git clone [https://github.com/yourusername/gitporto.git](https://github.com/yourusername/gitporto.git)
    cd gitporto
    
    ```
    
2.  **Configure Environment** Create a file named `.env` in the root folder and paste your key:
    
    ```
    DEEPSEEK_API_KEY=your_api_key_here
    DB_NAME=gitporto.db
    
    ```
    
3.  **Run Local Server** Execute this command in your terminal to handle dynamic routing:
    
    ```
    php -S localhost:8002 router.php
    
    ```
    
4.  **Access** Open `http://localhost:8002` in your browser.
    

##  File Structure

-   `index.html`: Landing page and registration.
    
-   `user.html`: Main portfolio template.
    
-   `user.js`: Frontend logic and CMS features.
    
-   `api.php`: Backend API handling AI and Database.
    
-   `router.php`: Local server routing.
    
-   `.env`: Secret configuration.
    

##  Tech Stack

-   **Frontend**: Tailwind CSS, FontAwesome.
    
-   **Backend**: PHP (Pure), SQLite.
    
-   **AI**: DeepSeek Chat API.
    

Built with ⚡ by **Ketut Dana**