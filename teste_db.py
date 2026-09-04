from sqlalchemy import create_engine, text

# Teste com 127.0.0.1 para evitar problemas de resolução IPv6 do Windows
url = "postgresql+psycopg2://ominpoint:ominpoint15@127.0.0.1:5432/omin_point"

try:
    engine = create_engine(url)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT current_user, current_database();")).fetchone()
        print(f" Conectado com sucesso! Usuário: {result[0]} | Banco: {result[1]}")
except Exception as e:
    print(f"❌ Erro ao conectar: {e}")