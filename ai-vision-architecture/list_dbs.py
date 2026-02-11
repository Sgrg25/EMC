import mysql.connector

try:
    conn = mysql.connector.connect(host='localhost', user='root', password='')
    cursor = conn.cursor()
    cursor.execute("SHOW DATABASES")
    for (db,) in cursor:
        print(db)
    conn.close()
except Exception as e:
    print(e)
