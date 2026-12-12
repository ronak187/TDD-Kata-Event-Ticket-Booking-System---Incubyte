from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    default_cors_origins: str
    database_url: str
    test_database_url: str
    jwt_secret: str
    jwt_expire_minutes: int = 60

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()